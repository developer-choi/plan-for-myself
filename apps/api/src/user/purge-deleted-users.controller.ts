import {Public} from '@nestjs/authentication';
import {Controller, Get, Headers, HttpCode, HttpStatus, UnauthorizedException} from '@nestjs/common';
import {ConfigService} from '@nestjs/config';
import {ApiExcludeController} from '@nestjs/swagger';
import type {Env} from '../config/env';
import {PurgeDeletedUsersJob} from './purge-deleted-users.job';

/* Vercel Cron이 매일 GET으로 호출하는 엔드포인트다. Vercel은 CRON_SECRET을 `Authorization: Bearer <값>`으로 실어 보낸다 */
@Public()
@ApiExcludeController()
@Controller('cron/purge-deleted-users')
export class PurgeDeletedUsersController {
  constructor(
    private readonly job: PurgeDeletedUsersJob,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Get()
  @HttpCode(HttpStatus.NO_CONTENT)
  async run(@Headers('authorization') authorization: string | undefined): Promise<void> {
    const secret = this.config.get('CRON_SECRET', {infer: true});
    if (secret === undefined || authorization !== `Bearer ${secret}`) {
      throw new UnauthorizedException();
    }
    await this.job.run();
  }
}
