import { countries, emailFor, nickPattern, userPattern } from "@/lib/member";

export async function POST(request: Request) {
  const fail = (error: string, status = 400) => Response.json({error},{status});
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
  const session = await fetch(url+"/auth/v1/user",{headers,cache:"no-store"});
  if (!session.ok) return fail("익명 세션을 다시 확인하세요.",403);
  const user = await session.json();
  if (!user.is_anonymous) return fail("이미 가입한 계정입니다.",403);
  const check = await fetch(url+"/rest/v1/rpc/morse_study",{
    method:"POST",headers,body:JSON.stringify({owner_id:user.id}),
  });
  if (!check.ok) return fail("회원 DB 설정을 확인하세요. 002_accounts.sql 적용이 필요합니다.",503);
  const updated = await fetch(url+"/auth/v1/admin/users/"+user.id,{
    method:"PUT",headers:{apikey:secret,"Content-Type":"application/json"},
    body:JSON.stringify({
      email:emailFor(username),email_confirm:true,password,
      app_metadata:{morse:{username,nick,country}},
    }),
  });
  if (!updated.ok) return fail("가입할 수 없습니다. 아이디나 닉네임 중복 및 비밀번호 조건을 확인하세요.",409);
  return Response.json({ok:true});
}
