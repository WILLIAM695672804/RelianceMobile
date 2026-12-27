import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';

import { MAX_FONT_SCALE } from '@/core/responsive';
import { useTheme } from '@/core/theme';
import {
  Avatar,
  Button,
  ChoiceChip,
  EmptyState,
  Icon,
  ImagePlaceholder,
  Pill,
  Screen,
  Tabs,
  Text,
  TopBar,
  type IconName,
} from '@/shared/ui';

export interface FeedPost {
  photo?: string | null;
  id: string;
  author: string;
  role: string;
  verified: boolean;
  official?: boolean;
  when: string;
  title: string;
  body: string;
  /** Légendes des visuels (« avant », « après »). */
  media: readonly string[];
  likes: number;
  comments: number;
  liked: boolean;
}

export interface FeedComment {
  photo?: string | null;
  id: string;
  author: string;
  text: string;
  when: string;
}

function PostCard({
  post,
  expanded = false,
  onOpen,
  onLike,
}: {
  post: FeedPost;
  expanded?: boolean;
  onOpen?: () => void;
  onLike: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const body = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Avatar name={post.author} uri={post.photo} size={40} brand={post.official} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text variant="labelStrong" numberOfLines={1} style={{ flexShrink: 1 }}>
              {post.author}
            </Text>
            {post.verified ? <Icon name="shield" size={14} tone="success" /> : null}
            {post.official ? (
              <Pill label={t('social:feedView.official')} tone="primary" size="sm" />
            ) : null}
          </View>
          <Text variant="caption" tone="muted" style={{ fontSize: 11 }}>
            {post.role} · {post.when}
          </Text>
        </View>
      </View>
      <Text variant="bodyStrong" style={{ marginBottom: 4 }}>
        {post.title}
      </Text>
      <Text
        variant="body"
        numberOfLines={expanded ? undefined : 4}
        style={{ fontSize: 14, lineHeight: 21 }}
      >
        {post.body}
      </Text>
      {post.media.length > 0 ? (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
          {post.media.slice(0, 2).map((caption, index) => (
            <View key={caption} style={{ flex: 1 }}>
              <ImagePlaceholder
                label={caption}
                height={130}
                radius={12}
                tone={index === 0 ? 'primary' : 'blue'}
              />
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 4,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.divider,
      }}
    >
      {onOpen ? (
        <Pressable accessibilityRole="button" accessibilityLabel={post.title} onPress={onOpen}>
          {body}
        </Pressable>
      ) : (
        body
      )}
      <View
        style={{
          flexDirection: 'row',
          gap: 18,
          marginTop: 4,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(post.liked ? 'social:feedView.unlike' : 'social:feedView.like')}
          accessibilityState={{ selected: post.liked }}
          onPress={onLike}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}
        >
          <Icon name="heart" size={18} tone={post.liked ? 'primary' : 'muted'} />
          <Text variant="label" tone={post.liked ? 'primary' : 'muted'}>
            {String(post.likes + (post.liked ? 1 : 0))}
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="chat" size={18} tone="muted" />
          <Text variant="label" tone="muted">
            {String(post.comments)}
          </Text>
        </View>
      </View>
    </View>
  );
}

export interface FeedViewProps {
  posts: readonly FeedPost[];
  liked: ReadonlySet<string>;
  onLike: (post: FeedPost) => void;
  onOpen: (post: FeedPost) => void;
  onCompose?: () => void;
  onBack?: () => void;
}

/** Fil de la communauté (maquette `FeedScreen`), présentation pure. */
export function FeedView({ posts, liked, onLike, onOpen, onCompose, onBack }: FeedViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [tab, setTab] = useState('all');
  return (
    <Screen testID="fil">
      <TopBar title={t('social:feedView.title')} onBack={onBack} />
      <Tabs
        items={(['all', 'pros', 'community', 'tips'] as const).map((key) => ({
          key,
          label: t(`social:feedView.tabs.${key}`),
        }))}
        activeKey={tab}
        onSelect={setTab}
      />
      <View>
        {onCompose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('social:feedView.compose')}
            onPress={onCompose}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: theme.colors.divider,
            }}
          >
            <View
              style={{
                flex: 1,
                height: 40,
                justifyContent: 'center',
                paddingHorizontal: 16,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text variant="label" tone="muted" numberOfLines={1}>
                {t('social:feedView.compose')}
              </Text>
            </View>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: theme.tint.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="image" size={18} tone="primary" />
            </View>
          </Pressable>
        ) : null}
        {posts.length === 0 ? (
          <EmptyState
            icon="sparkle"
            title={t('social:feedView.emptyTitle')}
            message={t('social:feedView.emptyBody')}
            actionLabel={onCompose ? t('social:feedView.emptyAction') : undefined}
            onAction={onCompose}
          />
        ) : null}
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={{ ...post, liked: liked.has(post.id) }}
            onOpen={() => onOpen(post)}
            onLike={() => onLike(post)}
          />
        ))}
      </View>
    </Screen>
  );
}

export interface PostViewProps {
  post: FeedPost;
  liked: boolean;
  comments: readonly FeedComment[];
  sending?: boolean;
  onBack: () => void;
  onLike: () => void;
  onComment: (text: string) => void;
}

/** Publication et commentaires (maquette `PostDetailScreen`), présentation pure. */
export function PostView({
  post,
  liked,
  comments,
  sending = false,
  onBack,
  onLike,
  onComment,
}: PostViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [draft, setDraft] = useState('');
  const send = () => {
    if (!draft.trim()) return;
    onComment(draft.trim());
    setDraft('');
  };
  return (
    <Screen
      testID="publication"
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              flex: 1,
              height: 44,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: theme.colors.border,
              paddingHorizontal: 12,
              justifyContent: 'center',
            }}
          >
            {draft.length === 0 ? (
              <Text
                variant="body"
                tone="muted"
                style={{ position: 'absolute', left: 12, fontSize: 14 }}
              >
                {t('social:postView.placeholder')}
              </Text>
            ) : null}
            <TextInput
              accessibilityLabel={t('social:postView.comment')}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={send}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={{
                padding: 0,
                fontFamily: theme.fontFamily.body,
                fontSize: 14,
                color: theme.colors.text,
              }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('social:postView.send')}
            disabled={!draft.trim() || sending}
            onPress={send}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: theme.colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: draft.trim() ? 1 : 0.5,
            }}
          >
            <Icon name="send" size={18} tone="onPrimary" />
          </Pressable>
        </View>
      }
    >
      <TopBar title={t('social:postView.title')} align="center" onBack={onBack} />
      <PostCard post={{ ...post, liked }} expanded onLike={onLike} />
      <View style={{ padding: 16, gap: 14 }}>
        <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1 }}>
          {t('social:postView.comments', { count: comments.length })}
        </Text>
        {comments.map((comment) => (
          <View key={comment.id} style={{ flexDirection: 'row', gap: 10 }}>
            <Avatar name={comment.author} uri={comment.photo} size={32} />
            <View
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
            >
              <Text variant="labelStrong">{comment.author}</Text>
              <Text variant="label" style={{ fontFamily: theme.fontFamily.body, marginTop: 2 }}>
                {comment.text}
              </Text>
              <Text variant="caption" tone="muted" style={{ fontSize: 10, marginTop: 4 }}>
                {comment.when}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

export type PostKind = 'photo' | 'tip' | 'review' | 'question';
const KINDS: readonly { key: PostKind; icon: IconName }[] = [
  { key: 'photo', icon: 'image' },
  { key: 'tip', icon: 'sparkle' },
  { key: 'review', icon: 'star' },
  { key: 'question', icon: 'info' },
];

export interface ComposeViewProps {
  photo?: string | null;
  author: string;
  suggestedTags: readonly string[];
  publishing?: boolean;
  /** Choix de l'audience ; masqué lorsque le serveur publie toujours pour tous. */
  audiences?: boolean;
  onCancel: () => void;
  onPublish: (values: {
    kind: PostKind;
    title: string;
    body: string;
    tags: string[];
    audience: 'public' | 'pros';
  }) => void;
}

/** Rédaction d'une publication (maquette `CreatePostScreen`), présentation pure. */
export function ComposeView({
  photo,
  author,
  suggestedTags,
  publishing = false,
  audiences = true,
  onCancel,
  onPublish,
}: ComposeViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [kind, setKind] = useState<PostKind>('photo');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [audience, setAudience] = useState<'public' | 'pros'>('public');
  const valid = body.trim().length > 0;

  return (
    <Screen testID="nouvelle-publication">
      <TopBar
        title={t('social:composer.title')}
        align="center"
        close
        onBack={onCancel}
        trailing={
          <Button
            label={t('social:composer.publish')}
            size="sm"
            disabled={!valid}
            loading={publishing}
            onPress={() =>
              onPublish({ kind, title: title.trim(), body: body.trim(), tags, audience })
            }
          />
        }
      />
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={author} uri={photo} size={40} />
          <View style={{ flex: 1 }}>
            <Text variant="labelStrong">{author}</Text>
            {audiences ? (
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                <ChoiceChip
                  label={t('social:composer.public')}
                  selected={audience === 'public'}
                  onPress={() => setAudience('public')}
                />
                <ChoiceChip
                  label={t('social:composer.pros')}
                  selected={audience === 'pros'}
                  onPress={() => setAudience('pros')}
                />
              </View>
            ) : null}
          </View>
        </View>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
        >
          {KINDS.map((item) => {
            const selected = item.key === kind;
            const color = selected ? theme.colors.background : theme.colors.text;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={t(`social:composer.kinds.${item.key}`)}
                onPress={() => setKind(item.key)}
                hitSlop={{ top: 6, bottom: 6 }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  height: 36,
                  paddingHorizontal: 12,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: selected ? theme.colors.text : theme.colors.border,
                  backgroundColor: selected ? theme.colors.text : theme.colors.surface,
                }}
              >
                <Icon name={item.icon} size={14} color={color} accent />
                <Text variant="labelStrong" style={{ color }}>
                  {t(`social:composer.kinds.${item.key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {/* Textes indicatifs dessinés par nos soins, comme dans `Field` : Android rend les siens
            dans la police du système. */}
        <View>
          {title.length === 0 ? (
            <Text
              variant="body"
              tone="muted"
              style={{
                position: 'absolute',
                fontFamily: theme.fontFamily.display,
                fontSize: 20,
                lineHeight: 26,
              }}
            >
              {t('social:composer.titleLabel')}
            </Text>
          ) : null}
          <TextInput
            accessibilityLabel={t('social:composer.titleLabel')}
            value={title}
            onChangeText={setTitle}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={{
              fontFamily: theme.fontFamily.display,
              fontSize: 20,
              color: theme.colors.text,
              padding: 0,
            }}
          />
        </View>
        <View>
          {body.length === 0 ? (
            <Text variant="body" tone="muted" style={{ position: 'absolute' }}>
              {t('social:composer.bodyPlaceholder')}
            </Text>
          ) : null}
          <TextInput
            accessibilityLabel={t('social:composer.bodyLabel')}
            value={body}
            onChangeText={setBody}
            multiline
            textAlignVertical="top"
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={{
              minHeight: 140,
              fontFamily: theme.fontFamily.body,
              fontSize: 15,
              lineHeight: 22,
              color: theme.colors.text,
              padding: 0,
            }}
          />
        </View>
        <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 1 }}>
          {t('social:composer.tags')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {suggestedTags.map((tag) => (
            <ChoiceChip
              key={tag}
              label={tag}
              selected={tags.includes(tag)}
              onPress={() =>
                setTags((current) =>
                  current.includes(tag)
                    ? current.filter((entry) => entry !== tag)
                    : [...current, tag],
                )
              }
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}
