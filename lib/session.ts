import { cookies } from "next/headers";
import { COOKIE_NAME, isAuthed } from "./auth";

/** For server components: is this visitor a member? */
export async function isMember(): Promise<boolean> {
  const jar = await cookies();
  return isAuthed(jar.get(COOKIE_NAME)?.value);
}
