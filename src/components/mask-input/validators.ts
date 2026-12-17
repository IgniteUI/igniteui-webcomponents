import {
  localizeMessage,
  requiredValidator,
  type Validator,
} from '#internals/validators.js';
import type IgcMaskInputComponent from './mask-input.js';

export const maskValidators: Validator<IgcMaskInputComponent>[] = [
  requiredValidator,
  {
    key: 'badInput',
    message: (host, formatValue) =>
      localizeMessage(host, formatValue, 'mask_validation_error'),
    isValid: (host) => host.isValidMaskPattern(),
    reads: ['mask', 'prompt'],
  },
];
