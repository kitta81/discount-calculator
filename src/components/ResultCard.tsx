import { Card, Group, Stack, Text } from '@mantine/core';

export interface ResultRow {
  label: string;
  value: string;
  emphasized?: boolean;
}

interface ResultCardProps {
  label: string;
  rows: ResultRow[];
}

/** 計算結果の表示。行ごとにラベルと値を並べる。 */
export function ResultCard({ label, rows }: ResultCardProps) {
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
      </Stack>
    </Card>
  );
}
