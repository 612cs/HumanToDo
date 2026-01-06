import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import * as fc from 'fast-check'
import LoadingSpinner from './LoadingSpinner.vue'
import ErrorToast from './ErrorToast.vue'
import BaseButton from './BaseButton.vue'
import BaseInput from './BaseInput.vue'
import BaseCard from './BaseCard.vue'
import WeightDisplay from './WeightDisplay.vue'

describe('UI Components', () => {
  it('LoadingSpinner should render correctly', () => {
    const wrapper = mount(LoadingSpinner, {
      props: {
        text: '加载中...'
      }
    })
    
    expect(wrapper.text()).toContain('加载中...')
    expect(wrapper.find('.animate-spin').exists()).toBe(true)
  })

  it('ErrorToast should render correctly', () => {
    const wrapper = mount(ErrorToast, {
      props: {
        title: '错误',
        message: '操作失败',
        modelValue: true
      },
      global: {
        stubs: {
          Teleport: true
        }
      }
    })
    
    expect(wrapper.text()).toContain('错误')
    expect(wrapper.text()).toContain('操作失败')
  })

  it('BaseButton should render with different variants', () => {
    const wrapper = mount(BaseButton, {
      props: {
        variant: 'primary'
      },
      slots: {
        default: '点击我'
      }
    })
    
    expect(wrapper.text()).toContain('点击我')
    expect(wrapper.classes()).toContain('bg-dopamine-purple')
  })

  it('BaseInput should handle v-model correctly', async () => {
    const wrapper = mount(BaseInput, {
      props: {
        modelValue: '',
        label: '装备名称',
        placeholder: '请输入装备名称'
      }
    })
    
    expect(wrapper.text()).toContain('装备名称')
    
    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('请输入装备名称')
    
    await input.setValue('帐篷')
    expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
    expect(wrapper.emitted()['update:modelValue'][0]).toEqual(['帐篷'])
  })

  it('BaseCard should render with slots', () => {
    const wrapper = mount(BaseCard, {
      props: {
        title: '装备卡片'
      },
      slots: {
        default: '这是卡片内容'
      }
    })
    
    expect(wrapper.text()).toContain('装备卡片')
    expect(wrapper.text()).toContain('这是卡片内容')
  })

  // **Feature: packlight-gear-manager, Property 14: 重量显示格式化**
  it('property: weight display formatting', () => {
    fc.assert(fc.property(
      fc.float({ min: 0, max: 100, noNaN: true }),
      fc.float({ min: 0, max: 100, noNaN: true }),
      (totalWeight, baseWeight) => {
        const wrapper = mount(WeightDisplay, {
          props: {
            totalWeight,
            baseWeight
          }
        })
        
        const text = wrapper.text()
        
        // 验证总重量格式化：应该包含 "kg" 并保留两位小数
        const totalWeightFormatted = `${totalWeight.toFixed(2)} kg`
        expect(text).toContain(totalWeightFormatted)
        
        // 验证基础重量格式化：应该包含 "kg" 并保留两位小数
        const baseWeightFormatted = `${baseWeight.toFixed(2)} kg`
        expect(text).toContain(baseWeightFormatted)
        
        // 验证格式化函数的正确性：任何重量值都应该转换为 "X.XX kg" 格式
        const formatRegex = /\d+\.\d{2} kg/g
        const matches = text.match(formatRegex)
        expect(matches).toBeTruthy()
        expect(matches!.length).toBeGreaterThanOrEqual(2) // 至少有总重量和基础重量两个格式化值
      }
    ), { numRuns: 100 })
  })

  // **Feature: packlight-gear-manager, Property 19: 背包选项显示格式**
  it('property: backpack options display format', async () => {
    const BackpackSelector = (await import('./BackpackSelector.vue')).default
    const { BACKPACK_STRATEGIES } = await import('../types/models')
    
    fc.assert(fc.property(
      fc.constantFrom(1, 2, 3), // selectedStrategy
      (selectedStrategy) => {
        const wrapper = mount(BackpackSelector, {
          props: {
            selectedStrategy
          }
        })
        
        const text = wrapper.text()
        
        // 验证：每个背包策略都应该显示容量（升）和重量上限（千克）
        for (const strategy of BACKPACK_STRATEGIES) {
          // 验证策略名称显示
          expect(text).toContain(strategy.name)
          
          // 验证容量和重量上限格式：应该显示为 "XXL / XXkg"
          const expectedFormat = `${strategy.capacity_l}L / ${strategy.weight_limit_kg}kg`
          expect(text).toContain(expectedFormat)
          
          // 验证格式的完整性：容量必须包含 "L"，重量上限必须包含 "kg"
          expect(text).toContain(`${strategy.capacity_l}L`)
          expect(text).toContain(`${strategy.weight_limit_kg}kg`)
        }
        
        // 验证所有策略都被显示
        expect(BACKPACK_STRATEGIES.length).toBe(3) // 确保有3个策略
        
        // 验证选中状态的正确性
        const buttons = wrapper.findAll('button')
        expect(buttons.length).toBe(BACKPACK_STRATEGIES.length)
        
        // 找到选中的按钮
        const selectedButton = buttons.find(button => {
          const strategy = BACKPACK_STRATEGIES.find(s => s.id === selectedStrategy)
          return strategy && button.text().includes(strategy.name)
        })
        
        if (selectedButton) {
          // 验证选中按钮的样式类
          expect(selectedButton.classes()).toContain('border-dopamine-purple')
        }
        
        wrapper.unmount()
      }
    ), { numRuns: 100 })
  })
})