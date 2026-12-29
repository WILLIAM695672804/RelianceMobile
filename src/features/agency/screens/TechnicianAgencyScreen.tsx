import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { describeError, normalizeError } from '@/core/errors';
import { formatDate } from '@/shared/format';
import {
  Banner,
  Button,
  Card,
  ConfirmSheet,
  EmptyState,
  QueryGate,
  Screen,
  Section,
  Text,
  TopBar,
} from '@/shared/ui';

import {
  useAnswerInvitation,
  useLeaveAgency,
  useMyAgency,
  useReceivedInvitations,
} from '../hooks/useAgency';

/** Agence du technicien : invitations à confirmer, fiche de l'agence rejointe et départ. */
export function TechnicianAgencyScreen({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const agency = useMyAgency();
  const invitations = useReceivedInvitations();
  const answer = useAnswerInvitation();
  const leave = useLeaveAgency();
  const [leaving, setLeaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = answer.isPending || leave.isPending;

  const run = async (action: () => Promise<string>) => {
    setNotice(null);
    setError(null);
    try {
      setNotice(await action());
    } catch (cause) {
      const appError = normalizeError(cause);
      setError(appError.serverMessage ?? describeError(appError, t));
    }
  };

  const mine = agency.data;
  return (
    <Screen
      testID="mon-agence"
      onRefresh={() => void Promise.all([agency.refetch(), invitations.refetch()])}
      refreshing={agency.isRefetching || invitations.isRefetching}
    >
      <TopBar title={t('agency:mine.title')} onBack={onBack} />
      <QueryGate queries={[agency, invitations]}>
        {() => (
          <View style={{ gap: 20 }}>
            <View style={{ paddingHorizontal: 20, gap: 12 }}>
              {notice ? <Banner tone="success" message={notice} /> : null}
              {error ? <Banner tone="danger" message={error} /> : null}
              {mine ? (
                <Card padding={20}>
                  <View style={{ gap: 8 }}>
                    <Text variant="section">{mine.name}</Text>
                    {mine.description ? <Text>{mine.description}</Text> : null}
                    {[mine.address, mine.contact_phone, mine.contact_email]
                      .filter(Boolean)
                      .map((line) => (
                        <Text key={line} variant="caption" tone="muted">
                          {line}
                        </Text>
                      ))}
                    <Button
                      label={t('agency:mine.leave')}
                      variant="ghost"
                      full
                      disabled={busy}
                      onPress={() => setLeaving(true)}
                    />
                  </View>
                </Card>
              ) : (
                <EmptyState
                  icon="user"
                  tone="neutral"
                  title={t('agency:mine.independent')}
                  message={t('agency:mine.independentBody')}
                />
              )}
            </View>
            {invitations.data!.length > 0 ? (
              <Section title={t('agency:mine.received')}>
                <View style={{ paddingHorizontal: 20, gap: 12 }}>
                  {invitations.data!.map((invitation) => (
                    <Card key={invitation.id} padding={16}>
                      <View style={{ gap: 8 }}>
                        <Text variant="bodyStrong">{invitation.agency.name}</Text>
                        {invitation.agency.description ? (
                          <Text>{invitation.agency.description}</Text>
                        ) : null}
                        {invitation.agency.address ? (
                          <Text variant="caption" tone="muted">
                            {invitation.agency.address}
                          </Text>
                        ) : null}
                        <Text variant="caption" tone="muted">
                          {t('agency:mine.deadline', { date: formatDate(invitation.expires_at) })}
                        </Text>
                        {invitation.role === 'admin' ? (
                          <Text variant="caption">{t('agency:mine.admin')}</Text>
                        ) : null}
                        {mine ? (
                          <Text variant="caption">
                            {t('agency:mine.leaveFirst', { name: mine.name })}
                          </Text>
                        ) : null}
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                          <View style={{ flex: 1 }}>
                            <Button
                              label={t('agency:mine.decline')}
                              variant="ghost"
                              full
                              disabled={busy}
                              onPress={() =>
                                void run(() =>
                                  answer.mutateAsync({ id: invitation.id, answer: 'decline' }),
                                )
                              }
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Button
                              label={t('agency:mine.accept')}
                              full
                              disabled={busy || Boolean(mine)}
                              onPress={() =>
                                void run(() =>
                                  answer.mutateAsync({ id: invitation.id, answer: 'accept' }),
                                )
                              }
                            />
                          </View>
                        </View>
                      </View>
                    </Card>
                  ))}
                </View>
              </Section>
            ) : null}
          </View>
        )}
      </QueryGate>
      <ConfirmSheet
        visible={leaving}
        destructive
        title={t('agency:mine.leave')}
        message={t('agency:mine.leaveMessage', { name: mine?.name ?? '' })}
        onConfirm={() => {
          setLeaving(false);
          void run(() => leave.mutateAsync());
        }}
        onCancel={() => setLeaving(false)}
      />
    </Screen>
  );
}
