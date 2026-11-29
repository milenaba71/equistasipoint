"""Ritira dalla revisione di Apple la versione indicata (per sostituire la build e reinviarla).

Uso: python3 asc_withdraw.py <bundle_id> <versione>
Variabili: KEY_ID, ISSUER_ID, KEY_PATH
"""
import sys

from asc_upload import call


def main(bundle_id, version):
    app = call("GET", "/apps?filter[bundleId]=%s" % bundle_id)["data"][0]
    ver = call("GET", "/apps/%s/appStoreVersions?filter[platform]=IOS&filter[versionString]=%s" % (app["id"], version))["data"][0]
    state = ver["attributes"].get("appStoreState")
    print("Versione %s: stato %s" % (version, state))
    if state in ("PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED"):
        print("Già fuori dalla revisione: si può sostituire la build"); return
    if state in ("READY_FOR_SALE", "READY_FOR_DISTRIBUTION"):
        print("::error::La versione è già pubblicata: non si può ritirare"); sys.exit(1)
    done = False
    for st in ("WAITING_FOR_REVIEW", "IN_REVIEW", "UNRESOLVED_ISSUES", "COMPLETE"):
        subs = call("GET", "/reviewSubmissions?filter[app]=%s&filter[platform]=IOS&filter[state]=%s" % (app["id"], st), allow_fail=True) or {"data": []}
        for sub in subs["data"]:
            print("Invio %s in stato %s: lo ritiro" % (sub["id"], st))
            if call("PATCH", "/reviewSubmissions/" + sub["id"], {"data": {"type": "reviewSubmissions", "id": sub["id"],
                    "attributes": {"canceled": True}}}, allow_fail=True) is not None:
                done = True
    ver = call("GET", "/appStoreVersions/" + ver["id"])["data"]
    print("Versione %s: stato dopo il ritiro %s" % (version, ver["attributes"].get("appStoreState")))
    if not done:
        print("::error::Nessun invio ritirato (stato %s)" % state); sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
