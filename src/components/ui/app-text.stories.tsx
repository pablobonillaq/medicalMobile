import type { Meta, StoryObj } from '@storybook/react-native-web-vite'
import { AppText } from './app-text'

const meta = {
  title: 'UI/AppText',
  component: AppText,
  args: { children: 'Agenda tu cita con la clínica' },
} satisfies Meta<typeof AppText>

export default meta
type Story = StoryObj<typeof meta>

// Titles and headings are headers for screen readers
export const Title: Story = { args: { variant: 'title' } }

export const Heading: Story = { args: { variant: 'heading' } }

export const Body: Story = { args: { variant: 'body' } }

export const Muted: Story = { args: { variant: 'muted' } }

export const Label: Story = { args: { variant: 'label' } }
