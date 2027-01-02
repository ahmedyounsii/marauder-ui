import type { TreeKey, TreeNode } from './tree.component';

// The nodes with one of them at another place, in new arrays. parent: key of its new parent, null for
// the top. index: its place among the children there, once it has left its old place.
// The same nodes when it can't go there: unknown, or inside itself
export function moveTreeNode<T>(
  nodes: TreeNode<T>[],
  key: TreeKey,
  parent: TreeKey | null,
  index: number,
): TreeNode<T>[] {
  const path = treePath(nodes, key);
  const moved = path?.at(-1);
  if (!moved || (parent !== null && !treePath(nodes, parent))) return nodes;
  if (parent !== null && treePath([moved], parent)) return nodes;

  const insert = (list: TreeNode<T>[]) => [...list.slice(0, index), moved, ...list.slice(index)];
  // Only the changed branches get new objects
  const rebuild = (list: TreeNode<T>[], owner: TreeKey | null): TreeNode<T>[] => {
    let changed = false;
    let result = list.flatMap((node) => {
      if (node.key === key) {
        changed = true;
        return [];
      }
      const before = node.children ?? [];
      const after = rebuild(before, node.key);
      if (after === before) return [node];
      changed = true;
      return [{ ...node, children: after }];
    });
    if (owner === parent) {
      changed = true;
      result = insert(result);
    }
    return changed ? result : list;
  };
  return rebuild(nodes, null);
}

// From the top to the node, both included. Null when it is not there
export function treePath<T>(nodes: readonly TreeNode<T>[], key: TreeKey): TreeNode<T>[] | null {
  for (const node of nodes) {
    if (node.key === key) return [node];
    const path = node.children && treePath(node.children, key);
    if (path) return [node, ...path];
  }
  return null;
}

// ---- Checkboxes: a parent is ticked when all its children are

type CheckNode = { key: TreeKey; children?: CheckNode[]; disabled?: boolean };
export type TreeCheckState = 'checked' | 'partial' | 'unchecked';

export function treeCheckState(node: CheckNode, selected: ReadonlySet<TreeKey>): TreeCheckState {
  if (!node.children?.length) return selected.has(node.key) ? 'checked' : 'unchecked';
  const states = node.children.map((child) => treeCheckState(child, selected));
  if (states.every((state) => state === 'checked')) return 'checked';
  return states.some((state) => state !== 'unchecked') ? 'partial' : 'unchecked';
}

// The selection with the parents that follow from their children
export function settleTreeChecks(nodes: readonly CheckNode[], selected: Set<TreeKey>): TreeKey[] {
  const settle = (node: CheckNode): boolean => {
    if (!node.children?.length) return selected.has(node.key);
    const all = node.children.map(settle).every(Boolean);
    if (all) selected.add(node.key);
    else selected.delete(node.key);
    return all;
  };
  nodes.forEach(settle);
  return [...selected];
}

// The selection after a click on a node: it ticks or unticks it, with everything under it.
// isShown: with a search, the hidden nodes don't change under the user
export function toggleTreeCheck(
  nodes: readonly CheckNode[],
  node: CheckNode,
  selection: readonly TreeKey[],
  isShown: ((node: CheckNode) => boolean) | null,
): TreeKey[] {
  const keys = new Set(selection);
  const shown = (children: CheckNode[] = []) => (isShown ? children.filter(isShown) : children);
  const isTicked = (other: CheckNode): boolean =>
    isShown && other.children?.length
      ? shown(other.children).every((child) => child.disabled || isTicked(child))
      : treeCheckState(other, keys) === 'checked';
  const tick = !isTicked(node);
  const walk = (other: CheckNode) => {
    if (!other.disabled) {
      if (tick) keys.add(other.key);
      else keys.delete(other.key);
    }
    shown(other.children).forEach(walk);
  };
  walk(node);
  return settleTreeChecks(nodes, keys);
}
