"""Legge lo stato delle versioni iOS su App Store Connect, senza modificare nulla.

Uso: python3 asc_status.py <bundle_id>
Variabili: KEY_ID, ISSUER_ID, KEY_PATH
"""
import sys

from asc_upload import call


def main(bundle_id):
    app = call("GET", "/apps?filter[bundleId]=%s" % bundle_id)["data"][0]
    vers = call("GET", "/apps/%s/appStoreVersions?filter[platform]=IOS&limit=5" % app["id"])["data"]
    for v in vers:
        a = v["attributes"]
        print("Versione %s: stato %s (rilascio %s, creata %s)" % (
            a.get("versionString"), a.get("appStoreState"), a.get("releaseType"), a.get("createdDate")))


if __name__ == "__main__":
    main(sys.argv[1])
