import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getBooleanValue,
    getFormArrayIndexes,
    getOptionalStringValue,
    getStringArrayValue,
    getStringValue,
    isHoneypotFilled,
} from '@/lib/forms/form-data';

describe('FormData helpers', () => {
    it('returns trimmed string values and ignores files', () => {
        const formData = new FormData();
        formData.set('name', '  Anna  ');
        formData.set('empty', '  ');
        formData.set('file', new Blob(['content']));

        assert.equal(getStringValue(formData, 'name'), 'Anna');
        assert.equal(getStringValue(formData, 'missing'), '');
        assert.equal(getStringValue(formData, 'file'), '');
        assert.equal(getOptionalStringValue(formData, 'name'), 'Anna');
        assert.equal(getOptionalStringValue(formData, 'empty'), undefined);
    });

    it('treats only a non-blank website field as a bot submission', () => {
        const human = new FormData();
        human.set('website', '  ');
        const bot = new FormData();
        bot.set('website', 'https://spam.example');

        assert.equal(isHoneypotFilled(new FormData()), false);
        assert.equal(isHoneypotFilled(human), false);
        assert.equal(isHoneypotFilled(bot), true);
    });

    it('returns trimmed non-empty string arrays', () => {
        const formData = new FormData();
        formData.append('tags', '  city  ');
        formData.append('tags', '');
        formData.append('tags', 'exam');

        assert.deepEqual(getStringArrayValue(formData, 'tags'), [
            'city',
            'exam',
        ]);
    });

    it('reads boolean values from checkbox and explicit true fields', () => {
        const formData = new FormData();
        formData.set('checkbox', 'on');
        formData.set('explicit', 'true');
        formData.set('falseValue', 'false');

        assert.equal(getBooleanValue(formData, 'checkbox'), true);
        assert.equal(getBooleanValue(formData, 'explicit'), true);
        assert.equal(getBooleanValue(formData, 'falseValue'), false);
        assert.equal(getBooleanValue(formData, 'missing'), false);
    });

    it('returns sorted indexes for nested form arrays', () => {
        const formData = new FormData();
        formData.set('variants.2.name', 'C');
        formData.set('variants.0.name', 'A');
        formData.set('variants.1.price', '100');
        formData.set('variants.x.name', 'ignored');
        formData.set('variants.-1.name', 'ignored');
        formData.set('other.5.name', 'ignored');

        assert.deepEqual(getFormArrayIndexes(formData, 'variants'), [0, 1, 2]);
    });
});
