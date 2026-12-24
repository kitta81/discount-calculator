import { Button, Card, Group, Stack, Text, Title } from '@mantine/core';
import type { HistoryEntry } from '../domain/types';

interface HistoryCardProps {
  entries: HistoryEntry[];
  /** 現在の計算を履歴に追加できるか（計算できる項目が1つ以上あるか） */
  canAdd: boolean;
  onAdd: () => void;
  onClear: () => void;
}

/** 計算履歴の表示。新しい順に並び、追加とクリアができる。 */
export function HistoryCard({ entries, canAdd, onAdd, onClear }: HistoryCardProps) {
  return (
    <Card withBorder padding="lg">
      <Stack gap="md">
        <Title order={2} size="h4">
          計算履歴
        </Title>
        <Group>
          <Button variant="default" onClick={onAdd} disabled={!canAdd}>
            現在の計算を履歴に追加
          </Button>
          <Button variant="default" onClick={onClear} disabled={entries.length === 0}>
            履歴をクリア
          </Button>
        </Group>
        {entries.length === 0 ? (
          <Text c="dimmed" size="sm">
            履歴はまだありません。
          </Text>
        ) : (
          <Stack gap="xs" role="list" aria-label="計算履歴の一覧">
            {entries.map((entry) => (
              <Group key={entry.id} role="listitem" justify="space-between" align="flex-start">
                <Text size="sm">{entry.summary}</Text>
                <Text c="dimmed" size="xs">
                  {new Date(entry.createdAt).toLocaleString('ja-JP')}
                </Text>
              </Group>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
