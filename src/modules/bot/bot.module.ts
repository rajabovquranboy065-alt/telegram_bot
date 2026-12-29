import { Module } from "@nestjs/common";
import { BotUpdate } from "./bot.update.js";
import { TelegrafModule } from "nestjs-telegraf";
import { ConfigModule, ConfigService } from "@nestjs/config";

@Module({
    imports: [TelegrafModule.forRootAsync({
         imports: [ConfigModule], 
         inject: [ConfigService], 
         useFactory: (configservie: ConfigService) => ({
             token: configservie.getOrThrow<string>('BOT_TOKEN') 
            }) })],
    providers: [BotUpdate]
})


export class BotModule { }