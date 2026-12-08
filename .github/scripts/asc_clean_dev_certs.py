"""Revoca i certificati di SVILUPPO accumulati dalle build automatiche.

Ogni build firma con un certificato di sviluppo nuovo: quando l'account Apple arriva al
numero massimo, Xcode non riesce più a crearne e l'archivio fallisce. Qui si revocano solo
i certificati di sviluppo (usa e getta); quelli di distribuzione non vengono toccati.
"""
import json, os, sys, time, urllib.error, urllib.request
import jwt

API = "https://api.appstoreconnect.apple.com/v1"
DEV_TYPES = ("DEVELOPMENT", "IOS_DEVELOPMENT")


def token():
    key = open(os.environ["KEY_PATH"]).read()
    now = int(time.time())
    return jwt.encode({"iss": os.environ["ISSUER_ID"], "iat": now, "exp": now + 600, "aud": "appstoreconnect-v1"},
                      key, algorithm="ES256", headers={"kid": os.environ["KEY_ID"], "typ": "JWT"})


def call(method, url):
    req = urllib.request.Request(url, method=method, headers={"Authorization": "Bearer " + token()})
    with urllib.request.urlopen(req) as r:
        body = r.read()
        return json.loads(body) if body else {}


def main():
    certs, url = [], API + "/certificates?limit=200&fields[certificates]=certificateType,displayName,expirationDate"
    while url:
        page = call("GET", url)
        certs += page.get("data", [])
        url = page.get("links", {}).get("next")
    dev = [c for c in certs if c["attributes"].get("certificateType") in DEV_TYPES]
    print("Certificati sull'account: %d, di cui di sviluppo: %d" % (len(certs), len(dev)))
    failed = 0
    for c in dev:
        a = c["attributes"]
        try:
            call("DELETE", API + "/certificates/" + c["id"])
            print("Revocato: %s (%s, scadenza %s)" % (a.get("displayName"), a.get("certificateType"), (a.get("expirationDate") or "")[:10]))
        except urllib.error.HTTPError as e:
            failed += 1
            print("::warning::Non revocato (HTTP %d): %s" % (e.code, a.get("displayName")))
    if dev and failed == len(dev):
        print("::error::Nessun certificato di sviluppo revocato: la chiave API non ha il permesso (serve ruolo Admin o App Manager)")
        sys.exit(1)


if __name__ == "__main__":
    main()
