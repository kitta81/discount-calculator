import {
  Button,
  Card,
  Container,
  Group,
  MantineProvider,
  NumberInput,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { HistoryCard } from './components/HistoryCard';
import { ResultCard } from './components/ResultCard';
import {
  buildHistorySummary,
  calcDiscount,
  changeRate,
  changeRateFormula,
  discountFormula,
  formatPercent,
  formatYen,
  originalPrice,
  originalPriceFormula,
  percentFormula,
  percentOf,
  taxExcludedPrice,
  taxIncludedPrice,
  taxRateComparison,
} from './domain/logic';
import { loadHistory, loadInputs, saveHistory, saveInputs } from './domain/storage';
import {
  DEFAULT_INPUTS,
  MAX_HISTORY,
  type CalcInputs,
  type HistoryEntry,
  type RoundingMode,
} from './domain/types';

function toNumber(value: number | string): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** 計算式の表示。式がなければ何も出さない。 */
function FormulaText({ label, formula }: { label: string; formula: string | null }) {
  if (formula === null) return null;
  return (
    <Text c="dimmed" size="sm" data-testid={label}>
      計算式: {formula}
    </Text>
  );
}

export default function App() {
  const [inputs, setInputs] = useState<CalcInputs>(() => loadInputs());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('floor');

  useEffect(() => {
    saveInputs(inputs);
  }, [inputs]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  function update(key: keyof CalcInputs) {
    return (value: number | string) => setInputs((prev) => ({ ...prev, [key]: toNumber(value) }));
  }

  const discount = calcDiscount(inputs.price, inputs.discountRate, inputs.taxRate, roundingMode);
  const taxComparison = taxRateComparison(inputs.price, inputs.discountRate, roundingMode);
  const change = changeRate(inputs.before, inputs.after);
  const historySummary = buildHistorySummary(inputs, roundingMode);

  function addHistory() {
    if (historySummary === null) return;
    const now = new Date();
    setHistory((prev) =>
      [
        {
          id: `${now.getTime()}-${prev.length}`,
          createdAt: now.toISOString(),
          summary: historySummary,
        },
        ...prev,
      ].slice(0, MAX_HISTORY),
    );
  }

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>割引・割合計算ツール</Title>
            <Text c="dimmed">
              割引後の価格・税込価格・元価格の逆算・割合を、入力するたびに即計算します。入力はブラウザの
              localStorage に保存され、再訪時に復元されます。金額の円未満は
              {roundingMode === 'round' ? '四捨五入' : '切り捨て'}です。
            </Text>
          </div>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                割引と税込価格
              </Title>
              <Group>
                <Text size="sm">端数処理</Text>
                <Button
                  variant={roundingMode === 'floor' ? 'filled' : 'default'}
                  onClick={() => setRoundingMode('floor')}
                >
                  切り捨て
                </Button>
                <Button
                  variant={roundingMode === 'round' ? 'filled' : 'default'}
                  onClick={() => setRoundingMode('round')}
                >
                  四捨五入
                </Button>
              </Group>
              <Group grow>
                <NumberInput
                  label="元価格（円・税抜）"
                  aria-label="元価格"
                  min={0}
                  value={inputs.price ?? ''}
                  onChange={update('price')}
                />
                <NumberInput
                  label="割引率（%）"
                  aria-label="割引率"
                  min={0}
                  max={100}
                  value={inputs.discountRate ?? ''}
                  onChange={update('discountRate')}
                />
                <NumberInput
                  label="消費税率（%）"
                  aria-label="消費税率"
                  min={0}
                  max={100}
                  value={inputs.taxRate ?? ''}
                  onChange={update('taxRate')}
                />
              </Group>
              <Group>
                {[10, 20, 30, 50].map((rate) => (
                  <Button
                    key={rate}
                    variant="default"
                    aria-label={`${rate}%引き`}
                    onClick={() => update('discountRate')(rate)}
                  >
                    {rate}%
                  </Button>
                ))}
              </Group>
              <Group>
                <Button variant="default" onClick={() => update('taxRate')(10)}>
                  税率10%
                </Button>
                <Button variant="default" onClick={() => update('taxRate')(8)}>
                  税率8%（軽減）
                </Button>
              </Group>
              <ResultCard
                label="割引計算の結果"
                rows={[
                  {
                    label: '割引額',
                    value: formatYen(discount?.discountAmount ?? null),
                    emphasized: true,
                  },
                  {
                    label: '割引後の価格（税抜）',
                    value: formatYen(discount?.afterDiscount ?? null),
                  },
                  { label: '消費税額', value: formatYen(discount?.taxAmount ?? null) },
                  {
                    label: '税込価格',
                    value: formatYen(discount?.taxIncluded ?? null),
                    emphasized: true,
                  },
                  {
                    label: '元価格の税込（割引なし）',
                    value: formatYen(taxIncludedPrice(inputs.price, inputs.taxRate, roundingMode)),
                  },
                  {
                    label: '税率8%の税込価格',
                    value: formatYen(taxComparison?.taxIncluded8 ?? null),
                  },
                  {
                    label: '税率10%の税込価格',
                    value: formatYen(taxComparison?.taxIncluded10 ?? null),
                  },
                  {
                    label: '税率の差額（10%−8%）',
                    value: formatYen(taxComparison?.difference ?? null),
                  },
                  {
                    label: '税込価格から見た税抜価格',
                    value: formatYen(
                      taxExcludedPrice(discount?.taxIncluded ?? null, inputs.taxRate, roundingMode),
                    ),
                  },
                ]}
              />
              <FormulaText
                label="割引計算の計算式"
                formula={discountFormula(
                  inputs.price,
                  inputs.discountRate,
                  inputs.taxRate,
                  roundingMode,
                )}
              />
            </Stack>
          </Card>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                元価格の逆算
              </Title>
              <Group grow>
                <NumberInput
                  label="割引後の価格（円）"
                  aria-label="割引後の価格"
                  min={0}
                  value={inputs.afterPrice ?? ''}
                  onChange={update('afterPrice')}
                />
                <NumberInput
                  label="割引率（%）"
                  aria-label="逆算の割引率"
                  min={0}
                  max={100}
                  value={inputs.reverseRate ?? ''}
                  onChange={update('reverseRate')}
                />
              </Group>
              <Group>
                {[10, 20, 30, 50].map((rate) => (
                  <Button
                    key={rate}
                    variant="default"
                    aria-label={`逆算${rate}%引き`}
                    onClick={() => update('reverseRate')(rate)}
                  >
                    {rate}%
                  </Button>
                ))}
              </Group>
              <ResultCard
                label="逆算の結果"
                rows={[
                  {
                    label: '元価格',
                    value: formatYen(originalPrice(inputs.afterPrice, inputs.reverseRate)),
                    emphasized: true,
                  },
                ]}
              />
              <FormulaText
                label="逆算の計算式"
                formula={originalPriceFormula(inputs.afterPrice, inputs.reverseRate)}
              />
            </Stack>
          </Card>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                割合・増減率
              </Title>
              <Group grow>
                <NumberInput
                  label="部分"
                  aria-label="部分"
                  min={0}
                  value={inputs.part ?? ''}
                  onChange={update('part')}
                />
                <NumberInput
                  label="全体"
                  aria-label="全体"
                  min={0}
                  value={inputs.whole ?? ''}
                  onChange={update('whole')}
                />
              </Group>
              <Group grow>
                <NumberInput
                  label="変更前"
                  aria-label="変更前"
                  min={0}
                  value={inputs.before ?? ''}
                  onChange={update('before')}
                />
                <NumberInput
                  label="変更後"
                  aria-label="変更後"
                  min={0}
                  value={inputs.after ?? ''}
                  onChange={update('after')}
                />
              </Group>
              <ResultCard
                label="割合計算の結果"
                rows={[
                  {
                    label: '部分は全体の',
                    value: formatPercent(percentOf(inputs.part, inputs.whole)),
                    emphasized: true,
                  },
                  {
                    label: '増減率',
                    value:
                      change === null ? '—' : `${change > 0 ? '+' : ''}${formatPercent(change)}`,
                    emphasized: true,
                  },
                ]}
              />
              <FormulaText
                label="割合計算の計算式"
                formula={percentFormula(inputs.part, inputs.whole)}
              />
              <FormulaText
                label="増減率の計算式"
                formula={changeRateFormula(inputs.before, inputs.after)}
              />
            </Stack>
          </Card>

          <HistoryCard
            entries={history}
            canAdd={historySummary !== null}
            onAdd={addHistory}
            onClear={() => setHistory([])}
          />

          <Button
            variant="default"
            onClick={() => {
              setInputs({ ...DEFAULT_INPUTS });
              setRoundingMode('floor');
            }}
          >
            初期値に戻す
          </Button>
        </Stack>
      </Container>
    </MantineProvider>
  );
}
