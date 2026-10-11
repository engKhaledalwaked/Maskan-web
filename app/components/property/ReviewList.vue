<template>
  <section class="reviews detail-review-surface" aria-labelledby="reviews-title">
    <header class="reviews-header">
      <div>
        <p>{{ $t('reviews.kicker') }}</p>
        <h2 id="reviews-title">{{ $t('reviews.title') }}</h2>
      </div>
      <span v-if="reviews.length" class="reviews-count">{{ reviews.length }}</span>
    </header>

    <div v-if="isLoading" class="reviews-skeleton" aria-busy="true" :aria-label="$t('common.loading')">
      <div v-for="index in 2" :key="index" class="review-skeleton-item">
        <span class="skeleton review-skeleton-avatar"></span>
        <span class="skeleton review-skeleton-line"></span>
        <span class="skeleton review-skeleton-line review-skeleton-line--short"></span>
      </div>
    </div>

    <div v-else-if="loadError" class="reviews-state" role="alert">
      <p>{{ loadError }}</p>
      <button type="button" class="btn btn-secondary" @click="loadReviews">
        {{ $t('common.retry') }}
      </button>
    </div>

    <div v-else-if="!reviews.length" class="reviews-state">
      <span class="reviews-state__icon"><MaskanIcon name="review" size="34px" /></span>
      <p>{{ $t('reviews.empty') }}</p>
    </div>

    <ul v-else class="reviews-list">
      <li v-for="review in reviews" :key="review.id" class="review-item">
        <div class="review-head">
          <div class="reviewer">
            <img
              v-if="review.reviewer?.avatar_url"
              :src="review.reviewer.avatar_url"
              :alt="reviewerName(review.reviewer)"
              class="reviewer-avatar"
              loading="lazy"
            />
            <div v-else class="reviewer-initials" aria-hidden="true">
              {{ initials(review.reviewer) }}
            </div>
            <div>
              <strong>{{ reviewerName(review.reviewer) }}</strong>
              <time :datetime="review.created_at"
                ><bdi>{{ formatDate(review.created_at) }}</bdi></time
              >
            </div>
          </div>
          <div class="stars" :aria-label="$t('reviews.rating_value', { rating: review.rating })">
            <span
              v-for="star in 5"
              :key="star"
              class="star"
              :class="{ filled: star <= review.rating }"
              aria-hidden="true"
              >★</span
            >
          </div>
        </div>
        <p v-if="review.comment" class="review-comment">{{ review.comment }}</p>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{ propertyId: string }>()
const { t, locale } = useI18n()

const reviews = ref<any[]>([])
const isLoading = ref(false)
const loadError = ref('')
let activeRequest = 0

async function loadReviews() {
  const requestId = ++activeRequest
  isLoading.value = true
  loadError.value = ''
  try {
    const response = await $fetch<any>(`/api/properties/${props.propertyId}/reviews`)
    if (requestId !== activeRequest) return
    if (!response.success) {
      loadError.value = response.error?.message || t('reviews.load_failed')
      return
    }
    reviews.value = response.data?.reviews || []
  } catch {
    if (requestId === activeRequest) loadError.value = t('reviews.load_failed')
  } finally {
    if (requestId === activeRequest) isLoading.value = false
  }
}

function reviewerName(reviewer: any) {
  if (!reviewer) return t('reviews.anonymous')
  return [reviewer.first_name, reviewer.last_name].filter(Boolean).join(' ') || t('reviews.anonymous')
}

function initials(reviewer: any) {
  const name = reviewerName(reviewer)
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part: string) => part[0])
    .join('')
    .toUpperCase()
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale.value === 'ar' ? 'ar-JO' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Amman',
  }).format(date)
}

defineExpose({ refresh: loadReviews })
onMounted(loadReviews)
watch(() => props.propertyId, loadReviews)
</script>

<style scoped>
.reviews {
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.reviews-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-md);
  margin-bottom: var(--space-lg);
}

.reviews-header p {
  margin: 0 0 0.15rem;
  color: var(--color-cta);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.reviews-header h2 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
}
.reviews-count {
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-full);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}

.reviews-state {
  display: grid;
  justify-items: center;
  gap: var(--space-sm);
  padding: var(--space-lg) 0;
  color: var(--color-text-secondary);
  text-align: center;
}
.reviews-state p {
  margin: 0;
}
.reviews-state__icon {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: var(--color-bg);
}

.reviews-skeleton {
  display: grid;
  gap: var(--space-md);
}
.review-skeleton-item {
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: var(--space-sm);
  align-items: center;
}
.review-skeleton-avatar {
  grid-row: span 2;
  width: 44px;
  height: 44px;
  border-radius: 50%;
}
.review-skeleton-line {
  width: 72%;
  height: 12px;
}
.review-skeleton-line--short {
  width: 44%;
}

.reviews-list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
.review-item {
  padding: var(--space-lg) 0;
  border-top: 1px solid var(--color-border-light);
}
.review-item:first-child {
  padding-top: 0;
  border-top: 0;
}
.review-item:last-child {
  padding-bottom: 0;
}
.review-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}
.reviewer {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  min-width: 0;
}
.reviewer-avatar,
.reviewer-initials {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--color-primary);
  color: #fff;
  object-fit: cover;
  font-size: var(--fs-sm);
  font-weight: 800;
}
.reviewer strong {
  display: block;
  overflow: hidden;
  color: var(--color-text-primary);
  font-size: var(--fs-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.reviewer time {
  display: block;
  margin-top: 0.1rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.stars {
  display: flex;
  flex: 0 0 auto;
  gap: 2px;
}
.star {
  color: var(--color-border);
  font-size: 18px;
}
.star.filled {
  color: var(--color-cta);
}
.review-comment {
  margin: var(--space-sm) 0 0 calc(42px + var(--space-sm));
  color: var(--color-text-secondary);
  line-height: 1.8;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

[dir='rtl'] .review-comment {
  margin-right: calc(42px + var(--space-sm));
  margin-left: 0;
}

@media (max-width: 520px) {
  .reviews {
    padding: var(--space-md);
    border-radius: var(--radius-md);
  }
  .review-head {
    flex-direction: column;
    gap: var(--space-xs);
  }
  .stars {
    margin-inline-start: calc(42px + var(--space-sm));
  }
  .review-comment,
  [dir='rtl'] .review-comment {
    margin-inline: 0;
  }
}
</style>
