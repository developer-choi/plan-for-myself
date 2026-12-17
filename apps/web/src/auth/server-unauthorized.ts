import 'server-only';
import {isUnauthorizedError} from '@plan-for-myself/shared/error';
import {redirect} from 'next/navigation';
import {toSignedOutUrl} from '@/auth/redirect';

/**
 * 서버 렌더링 중 받은 401이면 세션을 지우고 로그인 화면으로 보낸다. 401이 아니면 아무것도 하지 않는다.
 * 웹 세션은 살아 있는데 새 서버가 토큰을 거절하는 경우(서명 키가 바뀌었거나 다른 기기에서 탈퇴)에 오류 화면 대신 로그인 화면을 띄운다
 * @param pathWithSearch 다시 로그인한 뒤 돌아올 경로
 */
export function redirectIfUnauthorized(error: unknown, pathWithSearch: string): void {
  if (isUnauthorizedError(error)) {
    redirect(toSignedOutUrl(pathWithSearch));
  }
}
