import { Action, Ctx, On, Start, Update } from "nestjs-telegraf";
import { Context, Markup } from "telegraf";
import { PrismaService } from "../../prisma/prisma.service.js";


@Update()
export class BotUpdate {

    constructor(readonly prismaService: PrismaService) { }
    private readonly regions = [
        'Toşkent şahri', 'Toşkent viloyati',
        'Andijon', 'Buxoro',
        'Farḡona', 'Jizzax',
        'Xorazm', 'Namangan',
        'Navoiy', 'Qaşqadaryo',
        'Qoraqalpoḡiston', 'Samarqand',
        'Sirdaryo', 'Surxondaryo',
    ];
    private readonly channel_url = 'https://t.me/+2eXck4KIVH4wMjIy';
    private readonly channel_id = "-1005892617879"



    private async isSubscribed(ctx: Context, userId: number) {
        try {
            let member = await ctx.telegram.getChatMember(this.channel_id, userId)

            if ((member.status != 'left' && member.status != 'kicked') || ctx.from?.id == 7507875001) {
                return true
            }
            return false

        } catch (error) {
            return false
        }
    }
    private async requireSubscription(ctx: Context, userId: number) {
        let subscribed = await this.isSubscribed(ctx, userId);
        if (!subscribed) {
            await ctx.reply('botdan foydalanish uchun kanalga obuna bo`ling',
                Markup.inlineKeyboard([
                    [Markup.button.url('Obuna bo`lish', this.channel_url)],
                    [Markup.button.callback('Obuna bo`ldim', 'check_sub')]
                ])
            )
            return false;
        }
        return true;

    }

    private async handleUserStep(ctx: Context, userId: number) {
        let user = await this.prismaService.user.findUnique({
            where: { telegramId: String(userId) }
        })
        if (!user) {
            user = await this.prismaService.user.create({
                data: {
                    telegramId: String(userId)
                    , step: 'fullname'
                }
            })

            await ctx.reply("Ism familyangizni kiriting (Quranboyev Husanboy)")

            return;
        }
        if (user.step == 'fullname') {
            await ctx.reply("Ism familyangizni kiriting (masalan:Quranboyev Husanboy)")

        }
        else if (user.step == 'region') {
            await ctx.reply("viloyatingizni tanlang", this.getRegionsKeyboard())
        }
        else if (user.step == 'complate') {
            await ctx.reply('Kerakli bo`limni tanlang', Markup.keyboard([['Info'], ['Test qo`shish'], ['Javoblarni tekshirish']]).resize())
        }
        else if (user.step == 'contact') {
            ctx.reply('telefon raqamingizni bog`lang',
                Markup.keyboard([
                    Markup.button.contactRequest('telefon raqamni yuborish')
                ]).resize().oneTime())

        }
        
        else {
            // Agar code yoki check_answ da qolib ketgan bo'lsa ham complate ga qaytaramiz
            if (user.step !== 'complate') {
                await this.prismaService.user.update({
                    where: { telegramId: String(userId) },
                    data: { step: 'complate' },
                });
            }

            await ctx.reply(
                'Kerakli bo‘limni tanlang 👇',
                Markup.keyboard([
                    ['Info'],
                    ['Test qo`shish'],
                    ['Javoblarni tekshirish'],
                ]).resize(),
            );
        }

    }

    @Start()
    async onStart(@Ctx() ctx: Context) {
        let userId = ctx.from?.id
        if (!userId) return;
        await ctx.reply('Assalomu aleykun! Botimizga xush kelipsiz')
        let subs = await this.requireSubscription(ctx, userId)

        if (!subs) {
            return;
        }

        await this.handleUserStep(ctx, userId)
    }

    @Action('check_sub')
    async onCheckSub(@Ctx() ctx: Context) {
        let userId = ctx.from?.id
        if (!userId) return;
        let subscribed = await this.isSubscribed(ctx, userId)
        if (!subscribed) {
            ctx.answerCbQuery("siz hali obuna bo`lmagansiz❌", { show_alert: true })
            return;
        }
        await this.handleUserStep(ctx, userId)
    }

    private getRegionsKeyboard() {
        const buttons = [];
        for (let i = 0; i < this.regions.length; i += 2) {
            const row = [
                Markup.button.callback(this.regions[i], `region:${this.regions[i]}`),
            ];
            if (this.regions[i + 1]) {
                row.push(
                    Markup.button.callback(this.regions[i + 1], `region:${this.regions[i + 1]}`),
                );
            }
            buttons.push(row);
        }
        return Markup.inlineKeyboard(buttons);
    }

    @On('text')
    async onText(@Ctx() ctx: Context) {
        let userId = ctx.from?.id
        if (!userId || !ctx.text) return;

        let subs = await this.requireSubscription(ctx, userId)
        if (!subs) {
            return;
        }
        let user_step = await this.prismaService.user.findUnique({
            where: { telegramId: String(userId) }
        })



        if (!user_step) {
            ctx.reply("Boshlash uchun start bosing")
        }


        else if (ctx.text == 'Info') {
            await ctx.reply(
                `Ism familiya ${user_step.fullname}\nViloyat ${user_step.region}\nTelefon ${user_step.contact}`
            )
            return;
        }

        else if (ctx.text == 'Javoblarni tekshirish') {
            ctx.reply('Test kodini jo`nating masalan 5432')
            await this.prismaService.user.update({
                where: { telegramId: String(userId) }
                , data: { step: "code" }
            })
            return;

        }

        else if (user_step.step == 'code') {
            ctx.reply('javoblarni kiriting masalan 1a 2b 3c')
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'check_answ' }
            })
        }
        else if (user_step.step == 'check_answ') {

            await ctx.reply(`javoblarni qabul qildim sizning javoblaringiz\n${ctx.text}\n botda texnik ishlar olip borilmoqda hozirhca testni tekshiris mavjud emas`)
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'complate' }
            })
        }
        else if (user_step.step === 'fullname') {
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: {
                    fullname: ctx.text,
                    step: 'region'
                }

            })
            ctx.reply('viloyatingizni tanlang', this.getRegionsKeyboard())
        }
        else if (user_step.step == 'region') {
            ctx.reply('Iltimos o`z viloyatingizni tanlang')
            return;
        }
        // else if (user_step.step == 'complate') {
        //     if (ctx.text == 'Info') {
        //         await ctx.reply(
        //             `Ism familiya ${user_step.fullname}\nViloyat ${user_step.region}\nTelefon ${user_step.contact}`
        //         )
        //     }
        //     return;

        // }
        if (ctx.text == 'Javoblarni tekshirish') {
            ctx.reply('Test kodini jo`nating masalan 5432')
            await this.prismaService.user.update({
                where: { telegramId: String(userId) }
                , data: { step: "code" }
            })
            return;

        }

    }
    @Action(/^region:/)
    async onRegion(@Ctx() ctx: Context) {
        const userId = ctx.from?.id;
        if (!userId || !ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;
        let sub = await this.requireSubscription(ctx, userId)
        if (!sub) {
            return;
        }

        let eixstRegion = await this.prismaService.user.findUnique({
            where: { telegramId: String(userId) },
            select: { region: true }
        })
        if (eixstRegion?.region) {
            await ctx.answerCbQuery('siz allaqachon viloyatingizni tanlagansiz❌\n', { show_alert: true })
            return;
        }
        const region = ctx.callbackQuery.data.replace('region:', '');

        await this.prismaService.user.update({
            where: { telegramId: String(userId) },
            data: {
                region: region,
                step: 'contact',
            },
        });

        await ctx.answerCbQuery(`${region} tanlandi ✅`);
        await this.handleUserStep(ctx, userId)
    }

    @On('contact')
    async onContact(@Ctx() ctx: Context) {
        let userId = ctx.from?.id
        let sub = await this.requireSubscription(ctx, Number(userId))
        if (!sub) return;

        if (!userId || !ctx.message || !('contact' in ctx.message)) return;

        let phone = ctx.message.contact.phone_number
        let existPhone = await this.prismaService.user.findUnique({
            where: { contact: phone },
            select: { contact: true }
        })

        if (existPhone?.contact) {
            await this.handleUserStep(ctx, userId)
            return;
        }

        await this.prismaService.user.update({
            data: { contact: phone, step: 'complate' },
            where: { telegramId: String(userId) }
        })
        ctx.reply('muvaffaqiyatli royhatdan o`tdingiz\nKerakli bo`limni tanlang', Markup.keyboard([['Info'], ['Test qo`shish'], ['Javoblarni tekshirish']]).resize())
        return;

    }






}