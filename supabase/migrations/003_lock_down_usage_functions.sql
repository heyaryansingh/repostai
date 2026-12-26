-- Close client access to the usage accounting functions.
--
-- 002 revoked EXECUTE from PUBLIC, but Supabase's default privileges also grant
-- it to anon and authenticated directly on every new function in the public
-- schema, and a revoke from PUBLIC leaves those grants in place. Both functions
-- are SECURITY DEFINER and trust the user id they are given, so anyone holding
-- the public anon key could call release_request over the REST API to reset a
-- monthly quota, or consume_request to burn someone else's.

REVOKE ALL ON FUNCTION public.consume_request(UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_request(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_request(UUID, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_request(UUID, TEXT) TO service_role;
