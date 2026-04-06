CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- USERS TABLE
CREATE TABLE users(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(30) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    avatar_url TEXT,
    bio VARCHAR(160),
    is_online BOOLEAN DEFAULT FALSE,
    last_seen TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);

-- CONVERSATIONS TABLE
CREATE TABLE converstions(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) -- NULL FOR DMS, SET FOR GROUPS
    is_group BOOLEAN DEFAULT FALSE,
    avatar_url TEXT,  -- group avatar
    created_by UUID REFERENCES users(id) ON DELETE SET NUNLL,
    created_at  TIMESTAMP WITH ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH ZONE FALSE NOW()
);

-- Many-to-many between users and conversations
--  PARTICIPANTS (Junction Table)
CREATE TABLE participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    converstion_id UUID NOT NULL REFERENCES converstions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) DEFAULT 'member', -- 'admin' or 'member'
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_read_at TIMESTAMP WITH TIME ZONE --for unread count
    UNIQUE(converstion_id, user_id)
);
CREATE INDEX idx_participants_conv ON participants(conversation_id);
CREATE INDEX idx_participants_user ON participants(user_id);

-- MESSAGES TABLE
CREATE TABLE messages(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text', --'text','image','system'
    is_edited BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE,
    reply_to UUID NOT NULL REFERENCES messages(id), 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH ZONE DEFAULT NOT()
);
CREATE INDEX idx_messages_conv ON messages(conversation_id,created_at,DESC);
CREATE INDEX idx_messages_sender ON messages(sender_id);

-- READ RECEIPTS TABLE
-- Track which user read which message and when
CREATE TABLE read_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(message_id, user_id)
);
CREATE INDEX idx_receipts_message ON read_receipts(message_id);
CREATE INDEX idx_receipts_user ON read_receipts(user_id);

