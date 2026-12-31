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
    private readonly channel_url = 'http://t.me/test_uchun_ochild';
    private readonly channel_id = "@test_uchun_ochild"
    private activeTest = new Map<number, number>();

    private getMainMenu() {
        return Markup.keyboard([
            ['Info', 'Mening testlarim'],
            ['Test qo`shish', 'Javoblarni tekshirish'],
        ]).resize();
    }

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
            await ctx.reply('Kerakli bo`limni tanlang', this.getMainMenu())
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
                this.getMainMenu()
            );
        }

    }

    @Start()
    async onStart(@Ctx() ctx: Context) {
        let userId = ctx.from?.id
        if (!userId) return;
        await ctx.reply(
            'Assalomu alaykum! Botimizga xush kelibsiz 👋\n\n' +
            '📝 Bu bot orqali siz o‘z testlaringizni yaratishingiz va berilgan maxsus kod yordamida javoblarni avtomatik tekshirishingiz mumkin!'
        )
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

        else if (ctx.text == 'Mening testlarim') {
            if (!user_step.contact) {
                ctx.reply('Oldin ro`yhatdana o`tishni yakunlang!')
                return;
            }
            let existMytest = await this.prismaService.test.findMany({
                where: { creatorId: user_step.telegramId, isActive: true }
            })
            if (!existMytest.length) {
                ctx.reply('Hali sizda sizda testlar mavjud emas')
                return;
            }
            let count = existMytest.length
            for (const test of existMytest) {
                const formatted = (test.answers ?? '')
                    .split('')
                    .map((harf, index) => `${index + 1}${harf}`)
                    .join(', ');
                await ctx.reply(`🔑 Test kodingiz: ${test.code}\n📋 Javoblaringiz: ${formatted}\n📅 Sana:${test.createdAt.toLocaleDateString('uz-UZ')}`,Markup.inlineKeyboard([[Markup.button.callback('o`chirish',`del:${test.id}`)]]))
            }

        }

        else if (ctx.text == 'Test qo`shish') {
            if (!user_step.contact) {
                ctx.reply('Oldin ro`yhatdana o`tishni yakunlang!')
                return;
            }
            ctx.reply('Test javoblarini yuboring (namuna:1a,2b,3c)')
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'add_test' }
            })
        }



        else if (ctx.text == 'Info') {
            await ctx.reply(
                `Ism familiya-${user_step.fullname}\nViloyat-${user_step.region}\nTelefon-${user_step.contact}`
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
            const code = Number(ctx.text);
            if (Number.isNaN(code)) {
                await ctx.reply('Test kodini raqamda kiriting (masalan: 5432)');
                return;
            }

            const test = await this.prismaService.test.findUnique({
                where: { code },
            });

            if (!test || !test.isActive || !test.answers) {
                await ctx.reply('Bunday kodli faol test topilmadi ❌');
                return;
            }

            this.activeTest.set(userId, test.id);

            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'check_answ' }
            });

            await ctx.reply(
                `Test topildi ✅\n📝 Savollar soni: ${test.answers.length} ta\n\nJavoblarni kiriting (masalan: abcd yoki 1a 2b 3c):`
            );
            return;
        }
        else if (user_step.step == 'check_answ') {
            const testId = this.activeTest.get(userId);
            if (!testId) {
                await this.prismaService.user.update({
                    where: { telegramId: String(userId) },
                    data: { step: 'code' },
                });
                await ctx.reply('Test kodini qaytadan kiriting:');
                return;
            }

            const test = await this.prismaService.test.findUnique({
                where: { id: testId },
            });

            if (!test || !test.isActive || !test.answers) {
                this.activeTest.delete(userId);
                await this.prismaService.user.update({
                    where: { telegramId: String(userId) },
                    data: { step: 'complate' },
                });
                await ctx.reply('Bu test topilmadi yoki yopilgan ❌');
                return;
            }

            const userAns = ctx.text.toLowerCase().replace(/[^a-d]/g, '');
            if (userAns.length !== test.answers.length) {
                await ctx.reply(
                    `Bu testda ${test.answers.length} ta savol bor, siz ${userAns.length} ta javob yubordingiz ❌\nQaytadan yuboring:`
                );
                return;
            }

            let score = 0;
            for (let i = 0; i < test.answers.length; i++) {
                if (userAns[i] === test.answers[i]) {
                    score++;
                }
            }

            await this.prismaService.testResult.create({
                data: {
                    telegramId: String(userId),
                    fullname: user_step.fullname,
                    testId: test.id,
                    userAnswers: userAns,
                    score: score,
                    total_quest: test.answers.length,
                },
            });

            this.activeTest.delete(userId);
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'complate' }
            });

            await ctx.reply(
                `Natijangiz ✅\n\n🔑 Test kodi: ${test.code}\n📊 To‘g‘ri javoblar: ${score} / ${test.answers.length}`
            );
            return;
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
        else if (user_step?.step == 'add_test') {
            const answers = ctx.text.toLocaleLowerCase().replace(/[^a-d]/g, '')
            if (!answers.length) {
                await ctx.reply('Noto`g`ri format❌\n Namuna: abcd yoki 1a,2b,3c');
                return;
            }
            let code = Math.floor(1000 + Math.random() * 9000);
            while (await this.prismaService.test.findUnique({ where: { code } })) {
                code = Math.floor(1000 + Math.random() * 9000);
            }
            await this.prismaService.test.create({
                data: {
                    code: code,
                    answers: answers,
                    creatorId: String(userId)
                }
            })
            await this.prismaService.user.update({
                where: { telegramId: String(userId) },
                data: { step: 'complate' }
            });
            await ctx.reply(`Qabul qilindi✅ sizning test kodingiz-${code}\nJavoblaringiz-${ctx.text}`, this.getMainMenu())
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
        ctx.reply('muvaffaqiyatli royhatdan o`tdingiz\nKerakli bo`limni tanlang', this.getMainMenu())
        return;

    }
    @Action(/^del/)
    async DeleteTests(@Ctx() ctx:Context){
        if(!ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;
        let delTestId=ctx.callbackQuery.data.split(':')[1]
        await ctx.answerCbQuery("test o`chirildi",{show_alert:true})
        await ctx.deleteMessage().catch(()=>{})
        await this.prismaService.test.update({
            where:{id:Number(delTestId)},
            data:{isActive:false}

        })
        return;
    }






}