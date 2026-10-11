<template>
  <section v-if="eligibleBooking || hasSubmitted" class="review-form" aria-labelledby="review-form-title">
    <template v-if="!hasSubmitted">
      <div>
        <h3 id="review-form-title">{{ $t('reviews.write_title') }}</h3>
        <p class="review-form-helper">{{ $t('reviews.write_helper') }}</p>
      </div>

      <div ref="ratingGroup" class="rating-input" role="radiogroup" :aria-label="$t('reviews.rating_label')">
        <button
          v-for="star in 5"
          :key="star"
          type="button"
          class="rating-star"
          :class="{ filled: star <= rating }"
          :aria-checked="star === rating"
          :aria-label="$t('reviews.rating_value', { rating: star })"
          :tabindex="star === rating || (!rating && star === 1) ? 0 : -1"
          role="radio"
          @click="setRating(star)"
          @keydown="handleRatingKeydown($event, star)"
        >
          <span aria-hidden="true">★</span>
        </button>
      </div>

      <div class="comment-field">
        <label for="review-comment">{{ $t('reviews.comment_label') }}</label>
        <textarea
          id="review-comment"
          v-model="comment"
          class="form-input review-textarea"
          :placeholder="$t('reviews.comment_placeholder')"
          maxlength="1000"
          rows="4"
        ></textarea>
        <small dir="ltr">{{ comment.length }} / 1000</small>
      </div>

      <p v-if="errorMessage" class="status-message error" role="alert">{{ errorMessage }}</p>

      <button type="button" class="btn btn-primary review-submit" :disabled="!rating || isSubmitting" @click="submit">
        {{ isSubmitting ? $t('common.loading') : $t('reviews.submit') }}
      </button>
    </template>

    <div v-else class="review-success" role="status">
      <span><MaskanIcon name="check" mode="dark" size="24px" /></span>
      <div>
        <h3>{{ $t('reviews.thank_you_title') }}</h3>
        <p>{{ successMessage }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { isWithinReviewWindow } from '~~/shared/reviewWindow'

const props = defineProps<{ propertyId: string }>()
const emit = defineEmits<{ submitted: [] }>()

const { t } = useI18n()
const { getAuthHeaders, isAuthenticated } = useAuth()

const ratingGroup = ref<HTMLElement | null>(null)
const eligibleBooking = ref<any>(null)
const rating = ref(0)
const comment = ref('')
const isSubmitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const hasSubmitted = ref(false)
let eligibilityRequest = 0

async function findEligibleBooking() {
  const requestId = ++eligibilityRequest
  eligibleBooking.value = null
  hasSubmitted.value = false
  if (!isAuthenticated.value) return
  try {
    const response = await $fetch<any>('/api/bookings?scope=tenant', {
      headers: await getAuthHeaders(),
    })
    if (requestId !== eligibilityRequest || !response.success) return
    const bookings = response.data?.bookings || []
    eligibleBooking.value =
      bookings.find(
        (booking: any) =>
          booking.building?.id === props.propertyId &&
          ['confirmed', 'completed'].includes(booking.status) &&
          isWithinReviewWindow(booking),
      ) || null
  } catch {
    eligibleBooking.value = null
  }
}

function setRating(value: number, focus = false) {
  rating.value = Math.min(5, Math.max(1, value))
  if (focus) {
    nextTick(() => {
      const buttons = ratingGroup.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
      buttons?.[rating.value - 1]?.focus()
    })
  }
}

function handleRatingKeydown(event: KeyboardEvent, current: number) {
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    event.preventDefault()
    setRating(current === 5 ? 1 : current + 1, true)
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    event.preventDefault()
    setRating(current === 1 ? 5 : current - 1, true)
  } else if (event.key === 'Home') {
    event.preventDefault()
    setRating(1, true)
  } else if (event.key === 'End') {
    event.preventDefault()
    setRating(5, true)
  }
}

async function submit() {
  if (!rating.value || !eligibleBooking.value || isSubmitting.value) return
  isSubmitting.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const response = await $fetch<any>(`/api/properties/${props.propertyId}/reviews`, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: {
        rating: rating.value,
        comment: comment.value.trim(),
        bookingId: eligibleBooking.value.id,
      },
    })

    if (!response.success) {
      errorMessage.value = response.error?.message || t('reviews.failed')
      return
    }

    successMessage.value = t('reviews.success')
    hasSubmitted.value = true
    rating.value = 0
    comment.value = ''
    emit('submitted')
  } catch (error: any) {
    errorMessage.value = error?.data?.error?.message || t('reviews.failed')
  } finally {
    isSubmitting.value = false
  }
}

onMounted(findEligibleBooking)
watch([() => props.propertyId, isAuthenticated], findEligibleBooking)
</script>

<style scoped>
.review-form {
  display: grid;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}
.review-form h3 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--fs-lg);
}
.review-form-helper {
  margin: 0.15rem 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.7;
}
.rating-input {
  display: flex;
  width: fit-content;
  gap: 0.15rem;
  direction: ltr;
}
.rating-star {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-border);
  font-size: 29px;
}
.rating-star:hover,
.rating-star.filled {
  color: var(--color-cta);
}
.comment-field {
  display: grid;
  gap: var(--space-xs);
}
.comment-field label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: 800;
}
.comment-field small {
  justify-self: end;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}
.review-textarea {
  resize: vertical;
  min-height: 108px;
}
.status-message {
  margin: 0;
  padding: var(--space-sm);
  border-radius: var(--radius-sm);
  font-size: var(--fs-sm);
}
.status-message.error {
  background: rgba(239, 68, 68, 0.12);
  color: var(--color-error);
}
.review-submit {
  justify-self: start;
  min-width: 150px;
}
.review-success {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}
.review-success > span {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: var(--color-success);
}
.review-success h3 {
  font-size: var(--fs-md);
}
.review-success p {
  margin: 0.15rem 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (max-width: 520px) {
  .review-form {
    padding: var(--space-md);
    border-radius: var(--radius-md);
  }
  .rating-star {
    width: 38px;
    height: 38px;
  }
  .review-submit {
    width: 100%;
  }
}
</style>
