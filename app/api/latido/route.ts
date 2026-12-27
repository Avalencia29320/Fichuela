import { createClient } from "@supabase/supabase-js";
import { handleSchedule } from "@vercel/schedules";
import { SUPABASE_CLAVE, SUPABASE_URL } from "@/lib/supabase/entorno";

// Lo llama el programador de Vercel (vercel.json). Solo pregunta la hora a la base
// de datos: no lee ninguna tabla. Así Supabase ve actividad y no pausa el proyecto.
export const POST = handleSchedule(async () => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_CLAVE, { auth: { persistSession: false } });
  const { error } = await supabase.rpc("latido");
  if (error) throw new Error(`Latido sin respuesta: ${error.message}`);
});
