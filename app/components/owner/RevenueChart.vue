<template>
  <div class="chart-wrapper">
    <svg :viewBox="`0 0 ${width} ${height}`" class="chart-svg" role="img" :aria-label="$t('owner.stats.chart_aria')">
      <g v-for="(point, index) in points" :key="point.month">
        <rect
          :x="point.x"
          :y="point.y"
          :width="barWidth"
          :height="point.h"
          rx="6"
          class="chart-bar"
        />
        <text
          :x="point.x + barWidth / 2"
          :y="height - 6"
          class="chart-label"
          text-anchor="middle"
        >
          {{ formatMonth(point.month) }}
        </text>
        <text
          v-if="point.value > 0"
          :x="point.x + barWidth / 2"
          :y="point.y - 6"
          class="chart-value"
          text-anchor="middle"
        >
          {{ formatPrice(point.value) }}
        </text>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
interface Point { month: string; revenue: number }
const props = defineProps<{ data: Point[] }>()
const { locale } = useI18n()
const { formatPrice } = useUtils()

const width = 600
const height = 220
const padding = 32
const innerHeight = height - padding * 2

const max = computed(() => Math.max(1, ...props.data.map((d) => d.revenue)))
const barWidth = computed(() => {
  const slot = (width - padding * 2) / Math.max(1, props.data.length)
  return slot * 0.6
})

const points = computed(() => {
  const slot = (width - padding * 2) / Math.max(1, props.data.length)
  return props.data.map((d, i) => {
    const ratio = d.revenue / max.value
    const h = ratio * innerHeight
    return {
      month: d.month,
      value: d.revenue,
      x: padding + i * slot + (slot - barWidth.value) / 2,
      y: height - padding - h,
      h,
    }
  })
})

function formatMonth(value: string) {
  const [, m] = value.split('-')
  const monthNames = locale.value === 'ar'
    ? ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
    : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return monthNames[Number(m) - 1] || value
}
</script>

<style scoped>
.chart-wrapper {
  width: 100%;
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-md);
  padding: var(--space-md);
}

.chart-svg {
  width: 100%;
  height: auto;
}

.chart-bar {
  fill: var(--color-cta);
  opacity: 0.85;
}

.chart-label {
  fill: var(--color-text-tertiary);
  font-size: 11px;
}

.chart-value {
  fill: var(--color-text-secondary);
  font-size: 11px;
  font-weight: 700;
}
</style>
