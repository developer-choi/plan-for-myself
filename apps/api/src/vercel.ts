import './sentry/instrument';
import {NestFactory} from '@nestjs/core';
import {AppModule} from './app.module';
import {setupApp} from './app.setup';

/* Vercel Function 진입점. listen 없이 초기화한 Express 인스턴스를 요청 핸들러로 내보낸다. 로컬·Docker 실행은 main.ts가 맡는다 */
const app = await NestFactory.create(AppModule);
setupApp(app);
await app.init();

export default app.getHttpAdapter().getInstance();
