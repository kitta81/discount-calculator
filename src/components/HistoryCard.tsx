import { Button, Card, Group, Stack, Text, Title } from '@mantine/core';
import { useMemo, useState } from 'react';
import { averageDiscountRate, formatHistoryCsv } from '../domain/logic';
import type { HistoryEntry } from '../domain/types';

interface HistoryCardProps {
  entries: HistoryEntry[];
  /** 現在の計算を履歴に追加できるか（計算できる項目が1つ以上あるか） */
  canAdd: boolean;
  onAdd: () => void;
  onClear: () => void;
}

/** 計算履歴の表示。新しい順に並び、追加・クリア・CSVコピーができる。 */
export function HistoryCard({ entries, canAdd, onAdd, onClear }: HistoryCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle');
  const csvText = useMemo(() => formatHistoryCsv(entries), [entries]);
  const averageRate = useMemo(() => averageDiscountRate(entries), [entries]);
  const [prevCsvText, setPrevCsvText] = useState(csvText);
  if (csvText !== prevCsvText) {
    setPrevCsvText(csvText);
    setCopyState('idle');
  }

  async function copyCsv() {
    if (!navigator.clipboard) {
      setCopyState('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(csvText);
      setCopyState('done');
    } catch {
      setCopyState('failed');
    }
  }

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
          <Button variant="default" onClick={() => void copyCsv()} disabled={entries.length === 0}>
            {copyState === 'done'
              ? 'CSVをコピーしました'
              : copyState === 'failed'
                ? 'CSVをコピーできませんでした'
                : '履歴をCSVコピー'}
          </Button>
        </Group>
        {averageRate !== null && (
          <Text size="sm">
            平均割引率: {averageRate.average.toFixed(1)}%（{averageRate.count}件）
          </Text>
        )}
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
