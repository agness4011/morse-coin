// Keep the event vocabulary bounded. Only funnel steps get version-specific copies.
export const versionFunnels = [
  {title:"전체 이용", labels:["방문","학습·매칭 시작","다시 시작"], steps:[
    ["page_view"],["lesson_start","practice_start","duel_start","chat_start"],["lesson_start","practice_start","duel_start","chat_start"],
  ]},
  {title:"회원가입", labels:["비회원 방문","가입 폼 열기","입력 시작","가입 요청","가입 완료"], steps:[
    ["page_view"],["signup_form_view"],["signup_form_start"],["signup_form_submit"],["sign_up"],
  ], guest:true},
  {title:"받아쓰기 레슨", labels:["방문","레슨 시작","채점"], steps:[
    ["page_view"],["lesson_start"],["lesson_submit"],
  ]},
  {title:"입력 연습", labels:["방문","연습 시작","연습 완료"], steps:[
    ["page_view"],["practice_start"],["practice_complete"],
  ]},
  {title:"1:1 대결", labels:["방문","대결 신청","상대 연결","대결 완료"], steps:[
    ["page_view"],["duel_start"],["duel_match","duel_ai_match"],["duel_complete","duel_ai_complete"],
  ]},
  {title:"랜덤 채팅", labels:["방문","채팅 신청","상대 연결","메시지 전송"], steps:[
    ["page_view"],["chat_start"],["chat_match","chat_ai_match"],["chat_send","chat_ai_send"],
  ]},
];

const tracked = new Set(versionFunnels.flatMap(f => f.steps.flat()));
export function versionEvent(version:string, name:string) {
  return "vf_"+version.slice(1).replaceAll(".","_")+"_"+name;
}
export function isFunnelEvent(name:string) {
  return tracked.has(name);
}
