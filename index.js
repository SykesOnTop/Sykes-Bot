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
    PermissionsBitField,
    EmbedBuilder
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// =========================
// LOBBY MEMORY
// =========================
const lobbies = {};

// =========================
// BOT READY
// =========================
client.once(Events.ClientReady, async () => {

    console.log('✅ Bot Ready');

    // =========================
    // VERIFICATION BUTTON
    // =========================
    const verificationChannel = await client.channels.fetch('1503815969766903979');

    const verifyButton = new ButtonBuilder()
        .setCustomId('verify')
        .setLabel('Verify Me')
        .setStyle(ButtonStyle.Success);

    const verifyRow = new ActionRowBuilder().addComponents(verifyButton);

    await verificationChannel.send({
        content: '✅ Press the button below to request verification.',
        components: [verifyRow]
    });

    // =========================
    // LOBBY BUTTON
    // =========================
    const lobbyChannel = await client.channels.fetch('1503836728262131953');

    const lobbyButton = new ButtonBuilder()
        .setCustomId('create_lobby')
        .setLabel('Create Lobby')
        .setStyle(ButtonStyle.Primary);

    const lobbyRow = new ActionRowBuilder()
        .addComponents(lobbyButton);

    await lobbyChannel.send({
        content: '🎮 Press the button below to create a lobby.',
        components: [lobbyRow]
    });

});

// =========================
// INTERACTIONS
// =========================
client.on(Events.InteractionCreate, async interaction => {

    // =========================
    // BUTTONS
    // =========================
    if (interaction.isButton()) {

        // =========================
        // VERIFY BUTTON
        // =========================
        if (interaction.customId === 'verify') {

            const modal = new ModalBuilder()
                .setCustomId('verification_modal')
                .setTitle('Verification Request');

            const name = new TextInputBuilder()
                .setCustomId('name')
                .setLabel('Your Name')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            const gamertag = new TextInputBuilder()
                .setCustomId('gamertag')
                .setLabel('Your Gamertag')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(
                new ActionRowBuilder().addComponents(name),
                new ActionRowBuilder().addComponents(gamertag)
            );

            await interaction.showModal(modal);
        }

        // =========================
        // CREATE LOBBY
        // =========================
        if (interaction.customId === 'create_lobby') {

            const hasRole = interaction.member.roles.cache.some(
                r => r.name === '𝙷𝚘𝚜𝚝'
            );

            if (!hasRole) {

                return interaction.reply({
                    content: '❌ You do not have the Host role.',
                    ephemeral: true
                });
            }

            const modal = new ModalBuilder()
                .setCustomId('lobby_modal')
                .setTitle('Create Lobby');

            const map = new TextInputBuilder()
                .setCustomId('map')
                .setLabel('Map')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            const gamertag = new TextInputBuilder()
                .setCustomId('lobby_gamertag')
                .setLabel('Your Gamertag')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(
                new ActionRowBuilder().addComponents(map),
                new ActionRowBuilder().addComponents(gamertag)
            );

            await interaction.showModal(modal);
        }

        // =========================
        // JOIN LOBBY
        // =========================
        if (interaction.customId.startsWith('join_')) {

            const lobbyId = interaction.customId.split('_')[1];

            const lobby = lobbies[lobbyId];

            if (!lobby) return;

            if (lobby.players.includes(interaction.user.tag)) {

                return interaction.reply({
                    content: '❌ You are already inside this lobby.',
                    ephemeral: true
                });
            }

            if (lobby.players.length >= 4) {

                return interaction.reply({
                    content: '❌ This lobby is full.',
                    ephemeral: true
                });
            }

            lobby.players.push(interaction.user.tag);

            const embed = new EmbedBuilder()
                .setTitle('🎮 Active Lobby')
                .setDescription(
`🗺️ Map: ${lobby.map}

👑 Host: ${lobby.host}

👥 Players:
${lobby.players.map(p => `• ${p}`).join('\n')}

📦 Slots: ${lobby.players.length}/4`
                );

            await interaction.update({
                embeds: [embed]
            });
        }

        // =========================
        // LEAVE LOBBY
        // =========================
        if (interaction.customId.startsWith('leave_')) {

            const lobbyId = interaction.customId.split('_')[1];

            const lobby = lobbies[lobbyId];

            if (!lobby) return;

            lobby.players = lobby.players.filter(
                p => p !== interaction.user.tag
            );

            const embed = new EmbedBuilder()
                .setTitle('🎮 Active Lobby')
                .setDescription(
`🗺️ Map: ${lobby.map}

👑 Host: ${lobby.host}

👥 Players:
${lobby.players.map(p => `• ${p}`).join('\n')}

📦 Slots: ${lobby.players.length}/4`
                );

            await interaction.update({
                embeds: [embed]
            });
        }

        // =========================
        // CLOSE LOBBY
        // =========================
        if (interaction.customId.startsWith('close_')) {

            const lobbyId = interaction.customId.split('_')[1];

            const lobby = lobbies[lobbyId];

            if (!lobby) return;

            if (interaction.user.id !== lobby.hostId) {

                return interaction.reply({
                    content: '❌ Only the host can close this lobby.',
                    ephemeral: true
                });
            }

            delete lobbies[lobbyId];

            await interaction.update({
                content: '🔒 Lobby Closed.',
                embeds: [],
                components: []
            });
        }

        // =========================
        // APPROVE VERIFICATION
        // =========================
        if (interaction.customId.startsWith('approve_')) {

            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {

                return interaction.reply({
                    content: '❌ You do not have permission.',
                    ephemeral: true
                });
            }

            const userId = interaction.customId.split('_')[1];

            const member = await interaction.guild.members.fetch(userId);

            const role = interaction.guild.roles.cache.find(
                r => r.name === '𝚅𝚎𝚛𝚒𝚏𝚒𝚎𝚍'
            );

            if (role) {

                await member.roles.add(role);

            }

            try {

                await member.send(
`✅ Your verification request has been approved.

You now have full access to the server.`
                );

            } catch (error) {

                console.log('❌ Could not send DM.');

            }

            await interaction.update({
                content: `✅ Verification approved for ${member.user.tag}`,
                components: []
            });
        }

        // =========================
        // REJECT VERIFICATION
        // =========================
        if (interaction.customId.startsWith('reject_')) {

            if (!interaction.member.permissions.has(PermissionsBitField.Flags.ManageRoles)) {

                return interaction.reply({
                    content: '❌ You do not have permission.',
                    ephemeral: true
                });
            }

            const userId = interaction.customId.split('_')[1];

            const member = await interaction.guild.members.fetch(userId);

            try {

                await member.send(
`❌ Your verification request has been rejected.

Please contact the staff team for more information.`
                );

            } catch (error) {

                console.log('❌ Could not send DM.');

            }

            await interaction.update({
                content: `❌ Verification rejected for ${member.user.tag}`,
                components: []
            });
        }
    }

    // =========================
    // MODALS
    // =========================
    if (interaction.isModalSubmit()) {

        // =========================
        // VERIFICATION MODAL
        // =========================
        if (interaction.customId === 'verification_modal') {

            const name = interaction.fields.getTextInputValue('name');

            const gamertag = interaction.fields.getTextInputValue('gamertag');

            const staffChannel = await client.channels.fetch('1503820069652795402');

            const approve = new ButtonBuilder()
                .setCustomId(`approve_${interaction.user.id}`)
                .setLabel('Approve')
                .setStyle(ButtonStyle.Success);

            const reject = new ButtonBuilder()
                .setCustomId(`reject_${interaction.user.id}`)
                .setLabel('Reject')
                .setStyle(ButtonStyle.Danger);

            const row = new ActionRowBuilder()
                .addComponents(approve, reject);

            await staffChannel.send({
                content:
`📨 New Verification Request

👤 User: ${interaction.user.tag}
📝 Name: ${name}
🎮 Gamertag: ${gamertag}`,
                components: [row]
            });

            await interaction.reply({
                content: '✅ Your verification request has been sent to the staff team.',
                ephemeral: true
            });
        }

        // =========================
        // CREATE LOBBY MODAL
        // =========================
        if (interaction.customId === 'lobby_modal') {

            const map = interaction.fields.getTextInputValue('map');

            const gamertag = interaction.fields.getTextInputValue('lobby_gamertag');

            const lobbyId = Date.now().toString();

            lobbies[lobbyId] = {
                hostId: interaction.user.id,
                host: gamertag,
                map: map,
                players: [interaction.user.tag]
            };

            const embed = new EmbedBuilder()
                .setTitle('🎮 Active Lobby')
                .setDescription(
`🗺️ Map: ${map}

👑 Host: ${gamertag}

👥 Players:
• ${interaction.user.tag}

📦 Slots: 1/4`
                );

            const join = new ButtonBuilder()
                .setCustomId(`join_${lobbyId}`)
                .setLabel('Join')
                .setStyle(ButtonStyle.Success);

            const leave = new ButtonBuilder()
                .setCustomId(`leave_${lobbyId}`)
                .setLabel('Leave')
                .setStyle(ButtonStyle.Secondary);

            const close = new ButtonBuilder()
                .setCustomId(`close_${lobbyId}`)
                .setLabel('Close')
                .setStyle(ButtonStyle.Danger);

            const row = new ActionRowBuilder()
                .addComponents(join, leave, close);

            await interaction.reply({
                embeds: [embed],
                components: [row]
            });
        }
    }

});

client.login(process.env.TOKEN);