import {Module} from '@nestjs/common';
import {DatabaseModule} from '../db/database.module';
import {PurgeDeletedUsersController} from './purge-deleted-users.controller';
import {PurgeDeletedUsersJob} from './purge-deleted-users.job';
import {UserRepository} from './user.repository';

@Module({
  imports: [DatabaseModule],
  controllers: [PurgeDeletedUsersController],
  providers: [UserRepository, PurgeDeletedUsersJob],
  exports: [UserRepository],
})
export class UserModule {}
