import { Button, Card, Group, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { formatResultText } from '../domain/logic';

export interface ResultRow {
  label: string;
  value: string;
  emphasized?: boolean;
}

interface ResultCardProps {
  label: string;
  rows: ResultRow[];
}

/** 計算結果の表示。行ごとにラベルと値を並べ、全行をコピーできる。 */
export function ResultCard({ label, rows }: ResultCardProps) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'failed'>('idle');
  const [prevRowsText, setPrevRowsText] = useState(() => formatResultText(rows));
  const rowsText = formatResultText(rows);
  if (rowsText !== prevRowsText) {
    setPrevRowsText(rowsText);
    setCopyState('idle');
  }

  async function copyResult() {
    if (!navigator.clipboard) {
      setCopyState('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(rowsText);
      setCopyState('done');
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <Card withBorder padding="md" aria-label={label}>
      <Stack gap="xs">
        {rows.map((row) => (
          <Group key={row.label} justify="space-between">
            <Text c="dimmed" size="sm">
              {row.label}
            </Text>
            <Text
              size={row.emphasized ? 'xl' : 'md'}
              fw={row.emphasized ? 700 : 400}
              aria-live="polite"
            >
              {row.value}
            </Text>
          </Group>
        ))}
        <Group justify="flex-end">
          <Button
            variant="default"
            size="sm"
            aria-label={`コピーボタン: ${label.replace('の結果', '')}`}
            onClick={() => void copyResult()}
          >
            {copyState === 'done'
              ? 'コピーしました'
              : copyState === 'failed'
                ? 'コピーできませんでした'
                : '結果をコピー'}
          </Button>
        </Group>
      </Stack>
    </Card>
  );
}
