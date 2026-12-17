import type { DataState } from '../controllers/data.js';
import type { ComboRecord, Keys } from '../types.js';

const OrderBy = Object.freeze({ asc: 1, desc: -1 });

export default class GroupDataOperation<T extends object> {
  public apply(
    data: ComboRecord<T>[],
    controller: DataState<T>
  ): ComboRecord<T>[] {
    const {
      groupingOptions: { groupKey, valueKey, displayKey, direction },
    } = controller;

    if (!groupKey) {
      return data;
    }

    const grouped = Map.groupBy(
      data,
      (item) => (item.value[groupKey] as string) ?? 'Other'
    );

    const groups = Array.from(grouped);

    if (direction !== 'none') {
      const orderBy = OrderBy[direction];
      groups.sort(
        ([a], [b]) => orderBy * controller.compareCollator.compare(a, b)
      );
    }

    return groups.flatMap(([key, items]) => {
      return [
        {
          value: {
            [valueKey as Keys<T>]: key,
            [displayKey as Keys<T>]: key,
            [groupKey as Keys<T>]: key,
          } as T,
          header: true,
          position: -1,
          group: key,
        },
        ...items,
      ];
    });
  }
}
