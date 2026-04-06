import ConversationModel from '../models/Conversation.js';
import MessageModel from '../models/Message.js';
import UserModel from '../models/User.js';

export default {
  async index(req, res) {
    const [user, conversations] = await Promise.all([
      UserModel.findById(req.user.userId),
      ConversationModel.getForUser(req.user.userId),
    ]);

    // For each DM conversation, attach the partner's info
    for (const conv of conversations) {
      if (!conv.is_group) {
        const partner = await ConversationModel.getDMPartner(conv.id, req.user.userId);
        if (partner) {
          conv.display_name = partner.username;
          conv.partner_id = partner.id;
          conv.partner_online = partner.is_online;
        }
      } else {
        conv.display_name = conv.name || 'Group Chat';
      }
    }

    res.render('chat/index', { user, conversations });
  },

  async getConversations(req, res) {
    const conversations = await ConversationModel.getForUser(req.user.userId);
    for (const conv of conversations) {
      if (!conv.is_group) {
        const partner = await ConversationModel.getDMPartner(conv.id, req.user.userId);
        if (partner) {
          conv.display_name = partner.username;
          conv.partner_id = partner.id;
          conv.partner_online = partner.is_online;
        }
      } else {
        conv.display_name = conv.name || 'Group Chat';
      }
    }
    res.json(conversations);
  },

  async createConversation(req, res) {
    const { type, userId, name, userIds } = req.body;
    const conv =
      type === 'dm'
        ? await ConversationModel.findOrCreateDM(req.user.userId, userId)
        : await ConversationModel.createGroup(name, req.user.userId, userIds ?? []);
    res.status(201).json(conv);
  },

  async getMessages(req, res) {
    const allowed = await ConversationModel.isParticipant(
      req.params.id,
      req.user.userId
    );
    if (!allowed) return res.status(403).json({ error: 'Access denied' });

    const page = parseInt(req.query.page) || 1;
    const messages = await MessageModel.getForConversation(req.params.id, 50, page);
    await ConversationModel.updateLastRead(req.params.id, req.user.userId);
    res.json(messages);
  },

  async searchUsers(req, res) {
    const q = req.query.q ?? '';
    if (q.length < 2) return res.json([]);
    res.json(await UserModel.searchByUsername(q, req.user.userId));
  },
};