import { track, type PromptSource, type SignupField } from "@/lib/analytics";
import { nickPattern, userPattern } from "@/lib/member";

function field(target:EventTarget) {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
  const name=target.name;
  if (name==="username" || name==="password" || name==="nick" || name==="country") return name;
}

export function signupTracking() {
  let context:{prompt_source:PromptSource|"header"}|null=null;
  let last:SignupField|"none"="none";
  const completed=new Set<SignupField>();
  function start(name:SignupField) {
    if (!context) return;
    if (last==="none") track("signup_form_start",{...context,field_name:name});
    last=name;
  }
  function complete(target:EventTarget) {
    const name=field(target);
    if (!context || !name || completed.has(name) ||
        !(target instanceof HTMLInputElement || target instanceof HTMLSelectElement) || !target.validity.valid) return;
    const value=target.value;
    if (name==="country" || (name==="username" && !userPattern.test(value.trim().toLowerCase())) ||
        (name==="nick" && !nickPattern.test(value.trim())) ||
        (name==="password" && (value.length<8 || new TextEncoder().encode(value).length>72))) return;
    if (last==="none") start(name);
    completed.add(name);
    track("signup_field_complete",{...context,field_name:name});
  }
  function invalid(name:SignupField,error_type:"required"|"length"|"format"|"bytes") {
    if (context) track("signup_validation_error",{...context,field_name:name,error_type});
  }
  function abandon(abandon_reason:"close"|"login"|"leave") {
    if (context) track("signup_form_abandon",{...context,last_field:last,abandon_reason});
    context=null;
  }
  return {
    begin(prompt_source:PromptSource|"header") {
      context={prompt_source};
      last="none";
      completed.clear();
      track("signup_form_view",context);
    },
    change(target:EventTarget) {
      const name=field(target);
      if (!context || !name) return;
      start(name);
      // The default country is already valid. Only count an actual change.
      if (name==="country" && !completed.has(name)) {
        completed.add(name);
        track("signup_field_complete",{...context,field_name:name});
      }
    },
    nativeError(target:EventTarget) {
      const name=field(target);
      if (name && (target instanceof HTMLInputElement || target instanceof HTMLSelectElement))
        invalid(name,target.validity.valueMissing?"required":"length");
    },
    complete,invalid,abandon,
    click(){if (context) track("signup_submit_click",context);},
    toggle(show:boolean){if (context) track("signup_password_toggle",{...context,toggle_action:show?"show":"hide"});},
    fail(error_type:"session"|"rate_limit"|"rejected"|"server"|"network"){
      if (context) track("signup_api_error",{...context,error_type});
    },
    success(){context=null;},
  };
}
