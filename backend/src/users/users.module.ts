import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { AdminTimesheetsController } from './admin-timesheets.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    MulterModule.register({
      dest: './uploads',
    }),
  ],
 controllers: [UsersController, AdminTimesheetsController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}