"""
Supabase Client Singleton for Backend Service
"""

import os
from supabase import create_client, Client


def get_supabase_client() -> Client | None:
    url = os.getenv("NEXT_PUBLIC_SUPABASE_URL") or os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    if not url or not key:
        return None
    return create_client(url, key)
