import type {NextRequest} from 'next/server';
import {signOut} from '@/auth/next-auth';
import {toLoginUrl, toRedirectPath} from '@/auth/redirect';

/* 서버 렌더링 중 새 서버가 401로 응답하면 여기로 온다. 쿠키를 지우지 않고 로그인 화면으로만 보내면 프록시가 여전히 로그인 상태로 보고 되돌려 보낸다 */
export async function GET(request: NextRequest) {
  const redirectPath = toRedirectPath(request.nextUrl.searchParams.get('redirect'));
  await signOut({redirectTo: toLoginUrl(redirectPath, 'signed-out')});
}
