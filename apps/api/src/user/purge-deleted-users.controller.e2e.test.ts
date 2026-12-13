import {HttpStatus, type INestApplication} from '@nestjs/common';
import request from 'supertest';
import type {App} from 'supertest/types';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {startApp} from '../testing/start-app';
import {PurgeDeletedUsersJob} from './purge-deleted-users.job';

describe('GET /api/cron/purge-deleted-users', () => {
  let app: INestApplication<App>;
  let run: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    vi.stubEnv('CRON_SECRET', SECRET);
    run = vi.spyOn(PurgeDeletedUsersJob.prototype, 'run');
    app = await startApp();
    return async () => {
      await app.close();
      vi.restoreAllMocks();
      vi.unstubAllEnvs();
    };
  });

  describe('General cases', () => {
    it('CRON_SECRET이 맞으면 파기 작업을 실행하고 204를 반환해야 한다', async () => {
      await request(app.getHttpServer())
        .get(PATH)
        .set('Authorization', `Bearer ${SECRET}`)
        .expect(HttpStatus.NO_CONTENT);

      expect(run).toHaveBeenCalledOnce();
    });
  });

  describe('Exception cases', () => {
    it('Authorization이 다르면 401을 반환하고 실행하지 않아야 한다', async () => {
      await request(app.getHttpServer())
        .get(PATH)
        .set('Authorization', 'Bearer wrong-secret-0123456789')
        .expect(HttpStatus.UNAUTHORIZED);

      expect(run).not.toHaveBeenCalled();
    });

    it('Authorization이 없으면 401을 반환하고 실행하지 않아야 한다', async () => {
      await request(app.getHttpServer()).get(PATH).expect(HttpStatus.UNAUTHORIZED);

      expect(run).not.toHaveBeenCalled();
    });
  });
});

const PATH = '/api/cron/purge-deleted-users';
const SECRET = 'test-cron-secret-0123456789';
