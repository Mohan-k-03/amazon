import {formatCurrency} from '../../../scripts/utils/money.js';

describe('test suite: formatCurrency', ()=>{
    it('convert cents into dollers',()=>{
        expect(formatCurrency(20000)).toEqual('200.00');
    });

    it('works with zero',()=>{
        expect(formatCurrency(0)).toEqual('0.00');
    })

    it('rounds up to nearest value',()=>{
        expect(formatCurrency(244.5)).toEqual('2.45');
    })
});
