/* Vercel이 이 파일을 함수로 배포한다. Vercel의 NestJS 빌드는 TS를 파일별로만 변환해 shared 원본·확장자 없는 import를 풀지 못하므로, tsdown이 묶은 결과물을 그대로 쓴다 */
export {default} from '../dist/vercel.mjs';
