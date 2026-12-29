import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BotModule } from './modules/bot/bot.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AppController } from './app.controller.js';

@Module({
  imports: [ConfigModule.forRoot({isGlobal:true}),BotModule, PrismaModule],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
