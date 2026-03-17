import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { isWeb } from '@gluestack-ui/utils/nativewind-utils';

const baseStyle = isWeb
  ? 'font-sans tracking-sm my-0 bg-transparent border-0 box-border display-inline list-none margin-0 padding-0 position-relative text-start no-underline whitespace-pre-wrap word-wrap-break-word'
  : '';

export const textStyle = tva(
  {
    base: `text-reano-neutral-100 font-body ${baseStyle}`,

    variants: {
      isTruncated: {
        true: 'web:truncate',
      },
      bold: {
        true: 'font-heading',
      },
      underline: {
        true: 'underline',
      },
      strikeThrough: {
        true: 'line-through',
      },
      size: {
        '2xs': 'text-2xs',
        'xs': 'text-xs',
        'sm': 'text-sm',
        'md': 'text-base',
        'lg': 'text-lg',
        'xl': 'text-xl',
        '2xl': 'text-2xl',
        '3xl': 'text-3xl',
        '4xl': 'text-4xl',
        '5xl': 'text-5xl',
        '6xl': 'text-6xl',
      },
      sub: {
        true: 'text-xs',
      },
      italic: {
        true: 'italic',
      },
      highlight: {
        true: 'bg-yellow-500',
      },
    },
  },
  {
    twMergeConfig: {
      classGroups: {
        'text-color': [
          {
            text: [
              (v: string) =>
                /^reano-(neutral|main|green|red|yellow|blue)(-\d+)?$/.test(v) ||
                v === 'reano-scrim',
            ],
          },
        ],
        'font-size': [
          {
            text: [
              (v: string) =>
                /^reano-(display|h[12]|body|caption|helper|price|button)/.test(v),
            ],
          },
        ],
      },
    },
  }
);
