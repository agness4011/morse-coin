import { measureApi } from "@/app/api/performance";
import { countries, emailFor, nickPattern, userPattern } from "@/lib/member";
import { captureMessage, logger } from "@sentry/nextjs";

export function POST(request: Request) {
  return measureApi("register",dbFetch=>handle(request,dbFetch));
}

async function handle(request: Request,dbFetch:typeof fetch) {
  const fail = (error: string, status = 400) => Response.json({error},{status});
  const unavailable = (step:string) => {
    logger.error("Registration service unavailable", {step});
    captureMessage("Registration service unavailable", {level:"error", tags:{step}});
    return fail("연결할 수 없습니다. 잠시 후 다시 시도하세요.",503);
  };
  const limited = () => fail("요청이 너무 많습니다. 잠시 후 다시 시도하세요.",429);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return fail("서버의 회원가입 설정이 필요합니다.",503);
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return fail("익명 세션이 필요합니다.",401);
  const body = await request.json().catch(() => null);
  const {username,password,nick,country} = body ?? {};
  if (typeof username !== "string" || !userPattern.test(username) ||
      typeof password !== "string" || password.length<8 || new TextEncoder().encode(password).length>72 ||
      typeof nick !== "string" || !nickPattern.test(nick) || !countries.some(c => c.code===country)) {
    return fail("아이디, 비밀번호, 닉네임, 나라를 확인하세요.");
  }
  const headers = {apikey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    Authorization:"Bearer "+token,"Content-Type":"application/json"};
  const signal = AbortSignal.timeout(12000);
  const session = await fetch(url+"/auth/v1/user",{headers,cache:"no-store",signal}).catch(()=>null);
  if (!session || session.status>=500) return unavailable("session");
  if (session.status===429) return limited();
  if (!session.ok) return fail("익명 세션을 다시 확인하세요.",403);
  const user = await session.json();
  if (!user.is_anonymous) return fail("이미 가입한 계정입니다.",403);
  const attempt = await dbFetch(url+"/rest/v1/rpc/morse_registration_attempt",{
    method:"POST",headers,body:"{}",signal,
  }).catch(()=>null);
  if (attempt?.status===429) return limited();
  if (!attempt?.ok) return unavailable("limit");
  if (await attempt.json() !== true) return fail("회원가입은 10분에 5회까지 시도할 수 있습니다.",429);
  const check = await dbFetch(url+"/rest/v1/rpc/morse_study",{
    method:"POST",headers,body:JSON.stringify({owner_id:user.id}),signal,
  }).catch(()=>null);
  if (check?.status===429) return limited();
  if (!check?.ok) return unavailable("study");
  const updated = await fetch(url+"/auth/v1/admin/users/"+user.id,{
    method:"PUT",headers:{apikey:secret,"Content-Type":"application/json"},signal,
    body:JSON.stringify({
      email:emailFor(username),email_confirm:true,password,
      app_metadata:{morse:{username,nick,country}},
    }),
  }).catch(()=>null);
  if (!updated || updated.status>=500 || updated.status===401 || updated.status===403) return unavailable("update");
  if (updated.status===429) return limited();
  if (!updated.ok) return fail("가입할 수 없습니다. 아이디나 닉네임 중복 및 비밀번호 조건을 확인하세요.",409);
  logger.info("Registration completed");
  return Response.json({ok:true});
}
