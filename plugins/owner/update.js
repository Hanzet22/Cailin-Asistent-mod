/**

   * WhatsApp bot MinisterAgent using baileys (@wishkeysocket/baileys)
   * Type plugins  | Modules ESM
   * Creator Mommy kyu
   * Follow https://whatsapp.com/channel/0029Vb7gcbuLdQelWzrTzD3D
   * Follow https://whatsapp.com/channel/0029VbCsmdMC1Fu6NbIaaY2T

   ** Dilarang menjual   script ini.*

   ** [ID] - Baca file README.md untuk melihat panduan!
   ** [ENG] -  Read the README.md file to see the guide!

   ** Copyright (©) Mommy kyu 2026 **

**/

import { performOtaUpdate } from '../../core/updater.js';

let handler = async (m, { kyu, ctx }) => {
  await ctx.reply('🔄 *MinisterAgent OTA* — memeriksa & menerapkan update...');

  const result = await performOtaUpdate({ repoDir: process.cwd(), branch: 'main' });

  if (!result.ok) {
    const lines = [
      '❌ *Update GAGAL*',
      `├─ Tahap : ${result.step}`,
      `└─ Alasan: ${result.error}`,
    ];
    return ctx.reply(lines.join('\n'));
  }

  if (!result.updated) {
    return ctx.reply('✅ *MinisterAgent sudah versi terbaru* — tidak ada update yang diterapkan.');
  }

  const lines = [
    '✅ *Update OTA Berhasil*',
    `├─ Commit baru : ${result.to}`,
    `├─ Sebelumnya  : ${result.from}`,
    `├─ Behind      : ${result.behind} commit`,
    `├─ Reinstall   : ${result.needInstall ? 'ya (npm ci)' : 'tidak perlu'}`,
  ];

  if (ctx.args.some((a) => /^--?restart$/i.test(a))) {
    lines.push('└─ 🔁 Restarting process (butuh process manager seperti PM2/systemd)');
    await ctx.reply(lines.join('\n'));
    // Give the reply a moment to flush, then exit; the process manager
    // restarts the bot into the freshly updated code.
    setTimeout(() => process.exit(0), 1500);
    return;
  }

  lines.push('└─ ℹ️ Restart bot agar kode baru aktif (atau: `!update --restart`)');
  await ctx.reply(lines.join('\n'));
};

handler.help        = ['update', 'ota'];
handler.tags        = ['owner'];
handler.command     = /^(update|ota)$/i;
handler.description = 'OTA: tarik update terbaru dari repo GitHub, terapkan, dan (opsional) restart';
handler.owner       = true;

export default handler;
