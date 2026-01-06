import { describe, it, expect, vi } from 'vitest'
import * as fc from 'fast-check'
import { mount } from '@vue/test-utils'
import ConfirmDialog from './ConfirmDialog.vue'

describe('ConfirmDialog', () => {
  // **Feature: packlight-gear-manager, Property 20: 删除操作确认流程**
  it('property: delete operation confirmation flow', async () => {
    // 对话框配置生成器
    const dialogConfigArbitrary = fc.record({
      title: fc.string({ minLength: 1, maxLength: 100 }),
      message: fc.string({ minLength: 1, maxLength: 500 }),
      confirmText: fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
      cancelText: fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
    }).filter(config => 
      config.title.trim().length > 0 && 
      config.message.trim().length > 0 &&
      (config.confirmText === undefined || config.confirmText.trim().length > 0) &&
      (config.cancelText === undefined || config.cancelText.trim().length > 0)
    )

    await fc.assert(
      fc.asyncProperty(dialogConfigArbitrary, async (config) => {
        // 创建模拟的回调函数
        const onConfirm = vi.fn()
        const onCancel = vi.fn()
        const onUpdateModelValue = vi.fn()

        // 挂载组件
        const wrapper = mount(ConfirmDialog, {
          props: {
            title: config.title,
            message: config.message,
            confirmText: config.confirmText,
            cancelText: config.cancelText,
            modelValue: true
          },
          global: {
            stubs: {
              Teleport: true
            }
          }
        })

        // 监听事件
        wrapper.vm.$emit = vi.fn()
        
        // 验证：对话框应该显示正确的内容（HTML会自动trim空白字符）
        const titleElement = wrapper.find('h3')
        const messageElement = wrapper.find('p')
        expect(titleElement.text().trim()).toBe(config.title.trim())
        expect(messageElement.text().trim()).toBe(config.message.trim())
        
        // 验证：确认按钮文本（考虑文本可能被trim）
        const confirmButton = wrapper.find('button[class*="bg-dopamine-red"]')
        expect(confirmButton.exists()).toBe(true)
        expect(confirmButton.text().trim()).toBe((config.confirmText || '确认').trim())
        
        // 验证：取消按钮文本（考虑文本可能被trim）
        const cancelButton = wrapper.find('button[class*="border-neutral-200"]')
        expect(cancelButton.exists()).toBe(true)
        expect(cancelButton.text().trim()).toBe((config.cancelText || '取消').trim())

        // 测试确认流程
        await confirmButton.trigger('click')
        
        // 验证：点击确认按钮应该触发正确的事件
        const emittedEvents = wrapper.emitted()
        expect(emittedEvents.confirm).toBeTruthy()
        expect(emittedEvents['update:modelValue']).toBeTruthy()
        expect(emittedEvents['update:modelValue'][0]).toEqual([false])

        // 重新挂载测试取消流程
        const wrapper2 = mount(ConfirmDialog, {
          props: {
            title: config.title,
            message: config.message,
            confirmText: config.confirmText,
            cancelText: config.cancelText,
            modelValue: true
          },
          global: {
            stubs: {
              Teleport: true
            }
          }
        })

        const cancelButton2 = wrapper2.find('button[class*="border-neutral-200"]')
        await cancelButton2.trigger('click')
        
        // 验证：点击取消按钮应该触发正确的事件
        const emittedEvents2 = wrapper2.emitted()
        expect(emittedEvents2.cancel).toBeTruthy()
        expect(emittedEvents2['update:modelValue']).toBeTruthy()
        expect(emittedEvents2['update:modelValue'][0]).toEqual([false])

        wrapper.unmount()
        wrapper2.unmount()
      }),
      { numRuns: 100 }
    )
  })

  // 基本功能测试
  it('should render with default props', () => {
    const wrapper = mount(ConfirmDialog, {
      props: {
        title: '确认删除',
        message: '确定要删除这个装备吗？',
        modelValue: true
      },
      global: {
        stubs: {
          Teleport: true
        }
      }
    })

    expect(wrapper.text()).toContain('确认删除')
    expect(wrapper.text()).toContain('确定要删除这个装备吗？')
    expect(wrapper.text()).toContain('确认')
    expect(wrapper.text()).toContain('取消')
  })

  it('should emit events when buttons are clicked', async () => {
    const wrapper = mount(ConfirmDialog, {
      props: {
        title: '确认删除',
        message: '确定要删除这个装备吗？',
        modelValue: true
      },
      global: {
        stubs: {
          Teleport: true
        }
      }
    })

    // 点击确认按钮
    const confirmButton = wrapper.find('button[class*="bg-dopamine-red"]')
    await confirmButton.trigger('click')

    expect(wrapper.emitted().confirm).toBeTruthy()
    expect(wrapper.emitted()['update:modelValue']).toBeTruthy()
  })

  // **Feature: packlight-gear-manager, Property 21: 清单删除确认包含名称**
  it('property: kit deletion confirmation contains name', () => {
    fc.assert(fc.property(
      fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
      (kitName) => {
        // 模拟清单删除确认对话框的配置
        const title = '确认删除清单'
        const message = `确定要删除清单"${kitName}"吗？此操作无法撤销。`
        
        const wrapper = mount(ConfirmDialog, {
          props: {
            title,
            message,
            modelValue: true
          },
          global: {
            stubs: {
              Teleport: true
            }
          }
        })
        
        const text = wrapper.text()
        
        // 验证：确认对话框应该包含清单名称
        expect(text).toContain(kitName.trim())
        
        // 验证：确认对话框应该明确显示要删除的清单名称
        // 清单名称应该被引号包围以便用户识别
        expect(text).toContain(`"${kitName}"`)
        
        // 验证：对话框标题应该明确表明这是删除操作
        expect(text).toContain('删除清单')
        
        // 验证：对话框消息应该包含警告信息
        expect(text).toContain('此操作无法撤销')
        
        // 验证：对话框应该有确认和取消按钮
        const confirmButton = wrapper.find('button[class*="bg-dopamine-red"]')
        const cancelButton = wrapper.find('button[class*="border-neutral-200"]')
        
        expect(confirmButton.exists()).toBe(true)
        expect(cancelButton.exists()).toBe(true)
        
        // 验证：确认按钮应该使用危险色彩（红色）表明这是危险操作
        expect(confirmButton.classes()).toContain('bg-dopamine-red')
        
        wrapper.unmount()
      }
    ), { numRuns: 100 })
  })
})