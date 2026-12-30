import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = "https://eamtjrxhfnwlcfjzhkdd.supabase.co";
export const supabasePublishableKey = "sb_publishable_kuAxyXKMyY80qMgQBxuMeg_cw_1MIDG";

export const supabase = createClient(
    supabaseUrl,
    supabasePublishableKey
);