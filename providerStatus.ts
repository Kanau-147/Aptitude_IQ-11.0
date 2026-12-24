export class ProviderUnavailable extends Error {
  constructor(kind:'missing'|'limit'|'unavailable'){
    super(kind==='missing'?'No AI provider key is configured. Ask the portal administrator to add a provider key.':
      kind==='limit'?'The configured AI providers have reached a quota or rate limit. Try after the provider quota resets.':
      'The configured AI providers are temporarily unavailable. Try again shortly.');
  }
}
export class ChallengeVerificationIncomplete extends Error {
  constructor(verified:number,total:number){
    super(`Verified ${verified} of ${total} questions. Retry to keep these and fill the missing slots.`);
  }
}

export function providerMessage(error:unknown,fallback:string){
  return error instanceof ProviderUnavailable||error instanceof ChallengeVerificationIncomplete?error.message:fallback;
}

