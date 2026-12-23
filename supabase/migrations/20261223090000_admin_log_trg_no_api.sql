-- admin_log_trg è una funzione di trigger: parte da sola quando cambiano le
-- tabelle seguite dalla storia utenti. Non serve (e non deve) essere chiamabile
-- via API, quindi togliamo il permesso EXECUTE ai ruoli esterni.
-- I trigger continuano a funzionare: il permesso è controllato solo quando
-- il trigger viene creato, non quando scatta.
revoke execute on function public.admin_log_trg() from public, anon, authenticated;
