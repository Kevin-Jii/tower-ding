<template>
<view class="page memberPage">
  <view class="container memberContainer">
    <view class="statsCard">
      <view class="statItem">
        <view class="statIcon statIcon--blue"><LucideIcon name="users-round" color="#287fe5" :size="22" /></view>
        <view class="statLabel">会员总数</view>
        <view class="statValue">{{ totalMembers }}<text class="statUnit">人</text></view>
      </view>
      <view class="statItem">
        <view class="statIcon statIcon--green"><LucideIcon name="wallet-cards" color="#20a866" :size="22" /></view>
        <view class="statLabel">累计消费</view>
        <view class="statValue statValue--money"><text class="currency">¥</text>{{ formatMoney(totalConsumption) }}</view>
        <view class="statHint">总金额</view>
      </view>
      <view class="statItem">
        <view class="statIcon statIcon--orange"><LucideIcon name="chart-column-increasing" color="#e88924" :size="22" /></view>
        <view class="statLabel">活跃会员</view>
        <view class="statValue">{{ activeMembers }}<text class="statUnit">人</text></view>
        <view class="statHint">近 30 天</view>
      </view>
      <view class="statItem">
        <view class="statIcon statIcon--violet"><LucideIcon name="receipt-text" color="#7357cf" :size="22" /></view>
        <view class="statLabel">会员积分</view>
        <view class="statValue">{{ totalPoints }}</view>
        <view class="statHint">总积分</view>
      </view>
    </view>

    <view class="searchRow">
      <view class="searchBox">
        <LucideIcon name="package-search" color="#9aa6b7" :size="22" :stroke-width="1.8" />
        <input class="searchInput" :value="keyword" placeholder="搜索姓名 / 手机号 / 会员号" confirm-type="search" @input="onKeywordInput" @confirm="refresh" />
      </view>
      <view :class="['filterBtn', filterOpen ? 'filterBtn--on' : '']" @tap="filterOpen = !filterOpen">
        <LucideIcon name="settings" color="#17202a" :size="20" :stroke-width="1.8" />
        <text>筛选</text>
      </view>
    </view>

    <view v-if="filterOpen" class="filterPanel">
      <view class="filterGroup">
        <view class="filterTitle">会员状态</view>
        <view class="filterOptions">
          <view :class="['filterOption', activityFilter === 'all' ? 'filterOption--on' : '']" @tap="selectActivity('all')">全部</view>
          <view :class="['filterOption', activityFilter === 'active' ? 'filterOption--on' : '']" @tap="selectActivity('active')">近 30 天有消费</view>
          <view :class="['filterOption', activityFilter === 'inactive' ? 'filterOption--on' : '']" @tap="selectActivity('inactive')">暂无消费</view>
        </view>
      </view>
      <view class="filterGroup">
        <view class="filterTitle">会员等级</view>
        <view class="filterOptions">
          <view :class="['filterOption', levelFilter === null ? 'filterOption--on' : '']" @tap="selectLevel(null)">全部等级</view>
          <view :class="['filterOption', levelFilter === 1 ? 'filterOption--on' : '']" @tap="selectLevel(1)">等级 1</view>
          <view :class="['filterOption', levelFilter === 2 ? 'filterOption--on' : '']" @tap="selectLevel(2)">等级 2</view>
          <view :class="['filterOption', levelFilter === 3 ? 'filterOption--on' : '']" @tap="selectLevel(3)">等级 3</view>
        </view>
      </view>
      <view v-if="tagOptions.length" class="filterGroup">
        <view class="filterTitle">会员标签</view>
        <view class="filterOptions">
          <view :class="['filterOption', tagFilter === '' ? 'filterOption--on' : '']" @tap="selectTag('')">全部标签</view>
          <view v-for="tag in tagOptions" :key="tag.key" :class="['filterOption', tagFilter === tag.key ? 'filterOption--on' : '']" @tap="selectTag(tag.key)">
            <text v-if="tag.color" class="tagSwatch" :style="{ backgroundColor: tag.color }"></text>
            <text>{{ tag.name }}</text>
          </view>
        </view>
      </view>
      <view class="filterFooter">
        <view class="clearFilter" @tap="clearFilters">重置筛选</view>
        <view class="filterSummary">{{ activityLabel }} · {{ levelFilter === null ? '全部等级' : `等级 ${levelFilter}` }} · {{ tagFilterLabel }}</view>
      </view>
    </view>

    <view class="createCard" @tap="openCreate">
      <view class="createIcon"><LucideIcon name="users-round" color="#287fe5" :size="28" :stroke-width="1.8" /></view>
      <view class="createCopy">
        <view class="createTitle">新增会员</view>
        <view class="createHint">填写会员信息，快速创建新会员</view>
      </view>
      <view class="createAction">去新增 <text class="arrow">›</text></view>
    </view>

    <view class="listToolbar">
      <view class="listCount">共 {{ totalMembers }} 位会员</view>
      <view class="toolbarActions">
        <view class="sortTrigger" @tap="sortOpen = !sortOpen">{{ sortLabel }} <text class="sortArrow">⌄</text></view>
        <view class="viewToggle">
          <view :class="['viewBtn', viewMode === 'grid' ? 'viewBtn--on' : '']" @tap="setViewMode('grid')">▦</view>
          <view :class="['viewBtn', viewMode === 'list' ? 'viewBtn--on' : '']" @tap="setViewMode('list')">☷</view>
        </view>
      </view>
    </view>

    <view v-if="sortOpen" class="sortMenu">
      <view :class="['sortOption', sortMode === 'default' ? 'sortOption--on' : '']" @tap="selectSort('default')">默认排序</view>
      <view :class="['sortOption', sortMode === 'balance' ? 'sortOption--on' : '']" @tap="selectSort('balance')">余额从高到低</view>
      <view :class="['sortOption', sortMode === 'points' ? 'sortOption--on' : '']" @tap="selectSort('points')">积分从高到低</view>
    </view>

    <view class="list">
      <view v-if="loading" class="empty card">正在加载会员列表…</view>
      <view v-else-if="!filteredMembers.length" class="empty card">
        <view class="emptyTitle">暂无会员</view>
        <view class="emptyHint">调整筛选条件或新增一位会员</view>
      </view>
      <view v-for="member in filteredMembers" :key="member.id" :class="['memberCard', viewMode === 'list' ? 'memberCard--list' : '']" @tap="openConsumption(member)">
        <view class="memberAvatar">{{ memberInitial(member) }}</view>
        <view class="memberBody">
          <view class="memberHead">
            <view class="memberName" :style="{ color: memberNameColor(member) || undefined }">{{ memberName(member) }}</view>
            <view class="levelTag">等级 {{ member.level ?? 1 }}</view>
          </view>
          <view class="memberIdentity"><text>{{ member.phone || '未填写手机号' }}</text><text>会员号：{{ member.uid || member.id }}</text></view>
          <view class="memberBadges">
            <view class="balanceBadge">余额&nbsp; ¥{{ formatMoney(member.balance) }}</view>
            <view class="pointsBadge">积分&nbsp; {{ member.points ?? 0 }}</view>
          </view>
          <view class="memberFoot"><text>最近消费：{{ formatDate(member.recent_consumption_at) }}</text><text>消费 {{ member.consumption_count ?? 0 }} 次</text></view>
        </view>
        <view class="memberChevron">›</view>
      </view>
    </view>

    <HalfScreenDialog
      v-if="createOpen"
      title="新增会员"
      subtitle="建立资料后即可在记账时快速选择"
      @close="closeCreate"
    >
        <view class="fieldLabel">姓名 <text class="optional">选填</text></view>
        <input class="sheetInput" :value="form.name" placeholder="请输入会员姓名" @input="onNameInput" />
        <view class="fieldLabel">手机号 <text class="required">必填</text></view>
        <input class="sheetInput" :value="form.phone" type="number" placeholder="请输入手机号" @input="onPhoneInput" />
      <template #footer>
        <view :class="['submitBtn', saving ? 'submitBtn--disabled' : '']" @tap="submitMember">{{ saving ? '保存中…' : '保存会员' }}</view>
      </template>
    </HalfScreenDialog>
  </view>
</view>
</template>

<script lang="ts">
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'

import { computed, reactive, ref } from 'vue'

import LucideIcon from '../../components/LucideIcon.vue'
import HalfScreenDialog from '../../components/HalfScreenDialog.vue'
import { createMember, getMemberPage, getMemberStats, type Member, type MemberStats, type MemberTag } from '../../services/api'
import { formatMoney } from '../../shared/format'
import { useAuthStore } from '../../stores/auth'

type ActivityFilter = 'all' | 'active' | 'inactive'
type SortMode = 'default' | 'balance' | 'points'

export default {
  components: { LucideIcon, HalfScreenDialog },
  setup() {
    const auth = useAuthStore()
    const keyword = ref('')
    const members = ref<Member[]>([])
    const stats = ref<MemberStats>({})
    const total = ref(0)
    const loading = ref(false)
    const saving = ref(false)
    const createOpen = ref(false)
    const filterOpen = ref(false)
    const sortOpen = ref(false)
    const activityFilter = ref<ActivityFilter>('all')
    const levelFilter = ref<number | null>(null)
    const tagFilter = ref('')
    const sortMode = ref<SortMode>('default')
    const viewMode = ref<'grid' | 'list'>('grid')
    const form = reactive({ name: '', phone: '' })

    const filteredMembers = computed(() => {
      const rows = members.value.filter((member) => {
        if (levelFilter.value !== null && Number(member.level || 0) !== levelFilter.value) return false
        if (tagFilter.value && !memberTags(member).some((tag) => tag.key === tagFilter.value)) return false
        if (activityFilter.value === 'active' && !member.recent_consumption_at && !Number(member.consumption_count || 0)) return false
        if (activityFilter.value === 'inactive' && (member.recent_consumption_at || Number(member.consumption_count || 0) > 0)) return false
        return true
      })
      if (sortMode.value === 'balance') return [...rows].sort((a, b) => Number(b.balance || 0) - Number(a.balance || 0))
      if (sortMode.value === 'points') return [...rows].sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
      return rows
    })

    const totalMembers = computed(() => Number(stats.value.total ?? total.value ?? 0))
    const totalConsumption = computed(() => {
      if (stats.value.total_consumption_amount !== undefined) return Number(stats.value.total_consumption_amount || 0)
      return members.value.reduce((sum, member) => sum + Number(member.total_consumption_amount || 0), 0)
    })
    const activeMembers = computed(() => {
      if (stats.value.active_30_days !== undefined) return Number(stats.value.active_30_days || 0)
      return members.value.filter((member) => member.recent_consumption_at || Number(member.consumption_count || 0) > 0).length
    })
    const totalPoints = computed(() => {
      if (stats.value.total_points !== undefined) return Number(stats.value.total_points || 0)
      return members.value.reduce((sum, member) => sum + Number(member.points || 0), 0)
    })

    const sortLabel = computed(() => ({ default: '默认排序', balance: '余额从高到低', points: '积分从高到低' }[sortMode.value]))
    const activityLabel = computed(() => ({ all: '全部会员', active: '近 30 天有消费', inactive: '暂无消费' }[activityFilter.value]))
    const tagOptions = computed(() => {
      const options = new Map<string, { key: string; name: string; color: string }>()
      members.value.forEach((member) => {
        memberTags(member).forEach((tag) => {
          if (!options.has(tag.key)) options.set(tag.key, tag)
        })
      })
      return Array.from(options.values())
    })
    const tagFilterLabel = computed(() => tagOptions.value.find((tag) => tag.key === tagFilter.value)?.name || '全部标签')

    function onKeywordInput(event: any) {
      keyword.value = String(event?.detail?.value || '')
    }

    function onNameInput(event: any) {
      form.name = String(event?.detail?.value || '')
    }

    function onPhoneInput(event: any) {
      form.phone = String(event?.detail?.value || '')
    }

    function memberName(member: Member) {
      return member.name || member.phone || `会员 #${member.id}`
    }

    function normalizeTagColor(value?: string) {
      const color = String(value || '').trim()
      return /^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%a-z]+\))$/i.test(color) ? color : ''
    }

    function normalizeTag(tag: MemberTag | string) {
      if (typeof tag === 'string') {
        const name = tag.trim()
        return name ? { key: `name:${name}`, name, color: '' } : null
      }
      const name = String(tag?.name || tag?.label || tag?.tag_name || '').trim()
      if (!name) return null
      const id = String(tag?.id ?? '').trim()
      return {
        key: id ? `id:${id}` : `name:${name}`,
        name,
        color: normalizeTagColor(tag?.color || tag?.tag_color)
      }
    }

    function memberTags(member: Member) {
      if (!Array.isArray(member.tags)) return []
      return member.tags
        .map(normalizeTag)
        .filter((tag): tag is { key: string; name: string; color: string } => Boolean(tag))
    }

    function memberNameColor(member: Member) {
      return memberTags(member).find((tag) => tag.color)?.color || ''
    }

    function memberInitial(member: Member) {
      return String(member.name || member.phone || '会').slice(0, 1).toUpperCase()
    }

    function formatDate(value?: string) {
      const date = String(value || '').trim()
      return date ? date.slice(0, 10) : '暂无消费记录'
    }

    function openCreate() {
      createOpen.value = true
    }

    function closeCreate() {
      if (!saving.value) createOpen.value = false
    }

    function clearFilters() {
      activityFilter.value = 'all'
      levelFilter.value = null
      tagFilter.value = ''
      filterOpen.value = false
    }

    function selectActivity(value: ActivityFilter) {
      activityFilter.value = value
    }

    function selectLevel(value: number | null) {
      levelFilter.value = value
    }

    function selectTag(value: string) {
      tagFilter.value = value
    }

    function selectSort(value: SortMode) {
      sortMode.value = value
      sortOpen.value = false
    }

    function setViewMode(value: 'grid' | 'list') {
      viewMode.value = value
    }

    function openConsumption(member: Member) {
      const query = [
        `id=${encodeURIComponent(String(member.id))}`,
        `name=${encodeURIComponent(memberName(member))}`,
        `phone=${encodeURIComponent(String(member.phone || ''))}`
      ].join('&')
      Taro.navigateTo({ url: `/pages/member-consumption/index?${query}` })
    }

    async function refresh() {
      if (!auth.token) {
        await Taro.redirectTo({ url: '/pages/login/index' })
        return
      }
      loading.value = true
      try {
        const params = { store_id: auth.storeId || undefined, keyword: keyword.value.trim() || undefined, page: 1, page_size: 50 }
        const [pageData, statsData] = await Promise.all([
          getMemberPage(auth.token, params),
          getMemberStats(auth.token, { store_id: auth.storeId || undefined }).catch(() => ({} as MemberStats))
        ])
        members.value = pageData.list
        total.value = pageData.total
        stats.value = statsData
      } catch (error: any) {
        Taro.showToast({ title: error?.message || '加载失败', icon: 'none' })
      } finally {
        loading.value = false
      }
    }

    async function submitMember() {
      if (!auth.token || saving.value) return
      if (!form.phone.trim()) {
        Taro.showToast({ title: '请填写手机号', icon: 'none' })
        return
      }
      saving.value = true
      try {
        await createMember(auth.token, {
          store_id: auth.storeId || undefined,
          name: form.name.trim(),
          phone: form.phone.trim()
        })
        Taro.showToast({ title: '会员已新增', icon: 'success' })
        form.name = ''
        form.phone = ''
        createOpen.value = false
        await refresh()
      } catch (error: any) {
        Taro.showToast({ title: error?.message || '保存失败', icon: 'none' })
      } finally {
        saving.value = false
      }
    }

    useDidShow(() => refresh())

    usePullDownRefresh(async () => {
      await refresh()
      Taro.stopPullDownRefresh()
    })

    return {
      Taro,
      auth,
      keyword,
      members,
      filteredMembers,
      totalMembers,
      totalConsumption,
      activeMembers,
      totalPoints,
      loading,
      saving,
      createOpen,
      filterOpen,
      sortOpen,
      activityFilter,
      levelFilter,
      tagFilter,
      tagOptions,
      tagFilterLabel,
      sortMode,
      viewMode,
      sortLabel,
      activityLabel,
      form,
      onKeywordInput,
      onNameInput,
      onPhoneInput,
      memberName,
      memberNameColor,
      memberInitial,
      formatDate,
      formatMoney,
      openCreate,
      closeCreate,
      clearFilters,
      selectActivity,
      selectLevel,
      selectTag,
      selectSort,
      setViewMode,
      openConsumption,
      refresh,
      submitMember
    }
  }
}
</script>

<style lang="less" src="./index.less"></style>
