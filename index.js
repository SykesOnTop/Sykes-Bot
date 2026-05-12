require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    Events,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionsBitField
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// =========================
// BOT LISTO
// =========================
client.once(Events.ClientReady, async () => {

    console.log('✅ Bot listo');

    // CANAL DONDE APARECE EL BOTON
    const canalBoton = await client.channels.fetch('1503815969766903979');

    const boton = new ButtonBuilder()
        .setCustomId('verificar')
        .setLabel('Verificarme')
        .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(boton);

    await canalBoton.send({
        content: '✅ Presiona el botón para solicitar verificación.',
        components: [row]
    });

});

// =========================
// INTERACCIONES
// =========================
client.on(Events.InteractionCreate, async interaction => {

    // =========================
    // BOTONES
    // =========================
    if (interaction.isButton()) {

        // =========================
        // BOTON VERIFICAR
        // =========================
        if (interaction.customId === 'verificar') {

            const modal = new ModalBuilder()
                .setCustomId('modal_verificacion')
                .setTitle('Solicitud de Verificación');

            const nombre = new TextInputBuilder()
                .setCustomId('nombre')
                .setLabel('Tu nombre')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            const gamertag = new TextInputBuilder()
                .setCustomId('gamertag')
                .setLabel('Tu gamertag')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(
                new ActionRowBuilder().addComponents(nombre),
                new ActionRowBuilder().addComponents(gamertag)
            );

            await interaction.showModal(modal);
        }

        // =========================
        // APROBAR
        // =========================
        if (interaction.customId.startsWith('aprobar_')) {

            // SOLO ADMINS
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {

                return interaction.reply({
                    content: '❌ No tienes permisos.',
                    ephemeral: true
                });
            }

            const userId = interaction.customId.split('_')[1];

            const miembro = await interaction.guild.members.fetch(userId);

            // BUSCAR ROL
            const rol = interaction.guild.roles.cache.find(
                r => r.name === '𝚅𝚎𝚛𝚒𝚏𝚒𝚎𝚍'
            );

            if (rol) {

                console.log('✅ Rol encontrado');

                // DAR ROL
                await miembro.roles.add(rol);

                console.log('✅ Rol asignado');

            } else {

                console.log('❌ No encontré el rol');

            }

            // MENSAJE PRIVADO
            try {

                await miembro.send(
`✅ Tu verificación fue aprobada en el servidor.

Ya tienes acceso completo al servidor.`
                );

            } catch (error) {

                console.log('❌ No pude enviar DM al usuario.');

            }

            // ACTUALIZAR MENSAJE
            await interaction.update({
                content: `✅ Verificación aprobada para ${miembro.user.tag}`,
                components: []
            });
        }

        // =========================
        // RECHAZAR
        // =========================
        if (interaction.customId.startsWith('rechazar_')) {

            // SOLO ADMINS
            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {

                return interaction.reply({
                    content: '❌ No tienes permisos.',
                    ephemeral: true
                });
            }

            const userId = interaction.customId.split('_')[1];

            const miembro = await interaction.guild.members.fetch(userId);

            // MENSAJE PRIVADO
            try {

                await miembro.send(
`❌ Tu solicitud de verificación fue rechazada.

Contacta al staff para más información.`
                );

            } catch (error) {

                console.log('❌ No pude enviar DM al usuario.');

            }

            // ACTUALIZAR MENSAJE
            await interaction.update({
                content: `❌ Verificación rechazada para ${miembro.user.tag}`,
                components: []
            });
        }
    }

    // =========================
    // FORMULARIO
    // =========================
    if (interaction.isModalSubmit()) {

        if (interaction.customId === 'modal_verificacion') {

            const nombre = interaction.fields.getTextInputValue('nombre');

            const gamertag = interaction.fields.getTextInputValue('gamertag');

            // CANAL STAFF
            const canalStaff = await client.channels.fetch('1503820069652795402');

            // BOTON APROBAR
            const aprobar = new ButtonBuilder()
                .setCustomId(`aprobar_${interaction.user.id}`)
                .setLabel('Aprobar')
                .setStyle(ButtonStyle.Success);

            // BOTON RECHAZAR
            const rechazar = new ButtonBuilder()
                .setCustomId(`rechazar_${interaction.user.id}`)
                .setLabel('Rechazar')
                .setStyle(ButtonStyle.Danger);

            const row = new ActionRowBuilder()
                .addComponents(aprobar, rechazar);

            // ENVIAR SOLICITUD AL STAFF
            await canalStaff.send({
                content:
`📨 Nueva solicitud de verificación

👤 Usuario: ${interaction.user.tag}
📝 Nombre: ${nombre}
🎮 Gamertag: ${gamertag}`,
                components: [row]
            });

            // RESPUESTA PRIVADA
            await interaction.reply({
                content: '✅ Tu solicitud fue enviada al staff.',
                ephemeral: true
            });
        }
    }

});

client.login(process.env.TOKEN);