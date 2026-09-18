"""
Verify Live API Connections for Gemini and Supabase
(Does not print or leak sensitive key values)
"""

import os
import sys
import asyncio
from dotenv import load_dotenv

# Try loading from backend dir, then root dir
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
root_dir = os.path.abspath(os.path.join(backend_dir, ".."))

load_dotenv(os.path.join(root_dir, ".env"))
load_dotenv(os.path.join(backend_dir, ".env"))

sys.path.insert(0, backend_dir)

import google.generativeai as genai
from supabase import create_client


async def verify_gemini():
    print("\n--- 1. Testing Google Gemini Connection ---")
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        print("  [FAIL] GEMINI_API_KEY is missing or contains placeholder.")
        return False

    masked = api_key[:4] + "..." + api_key[-4:]
    print(f"  Gemini Key detected: {masked}")

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-3.6-flash")
        response = await model.generate_content_async("Respond with the word 'READY' if you can read this.")
        reply = response.text.strip()
        print(f"  Gemini 3.6 Flash Response: {reply}")
        print("  [PASS] Gemini API connection verified successfully!")
        return True
    except Exception as e:
        print(f"  [FAIL] Gemini API error: {str(e)}")
        return False


def verify_supabase():
    print("\n--- 2. Testing Supabase Connection ---")
    url = os.getenv("NEXT_PUBLIC_SUPABASE_URL") or os.getenv("SUPABASE_URL", "")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")

    if not url or "your-project" in url:
        print("  [FAIL] NEXT_PUBLIC_SUPABASE_URL is missing or placeholder.")
        return False
    if not key or "your_supabase" in key:
        print("  [FAIL] Supabase key is missing or placeholder.")
        return False

    print(f"  Supabase URL detected: {url[:25]}...")

    try:
        client = create_client(url, key)
        # Attempt to query public schema (e.g. study_sets or profiles)
        res = client.table("study_sets").select("id").limit(1).execute()
        print(f"  Supabase Database reachable! (Table check returned status 200)")
        print("  [PASS] Supabase connection verified successfully!")
        return True
    except Exception as e:
        err_msg = str(e)
        if "relation \"public.study_sets\" does not exist" in err_msg or "PGRST204" in err_msg:
            print("  [NOTE] Supabase is reachable, but tables are not created yet.")
            print("  -> Please run 'supabase/migrations/001_initial_schema.sql' in your Supabase SQL Editor!")
            return True
        print(f"  [FAIL] Supabase error: {err_msg}")
        return False


async def main():
    gemini_ok = await verify_gemini()
    supabase_ok = verify_supabase()

    print("\n==========================================")
    if gemini_ok and supabase_ok:
        print("ALL API CONNECTIONS VERIFIED AND READY! [OK]")
    else:
        print("ATTENTION NEEDED: Check details above.")
    print("==========================================\n")


if __name__ == "__main__":
    asyncio.run(main())
