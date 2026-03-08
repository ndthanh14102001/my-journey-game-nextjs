import { NextResponse } from "next/server";

import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    const tableName = process.env.SUPABASE_TEST_TABLE ?? "tasks";

    const { data, error, count } = await supabase
      .from(tableName)
      .select("*", { count: "exact" })
      .limit(1);

    if (error) {
      return NextResponse.json(
        {
          connected: false,
          table: tableName,
          error: error.message,
          hint: "Set SUPABASE_TEST_TABLE to an existing table your anon key can read.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      connected: true,
      table: tableName,
      rowCount: count ?? null,
      sample: data?.[0] ?? null,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
