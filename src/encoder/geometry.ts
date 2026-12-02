export const QUIET_ZONE = 4

function alignmentCoordinates(version: number, size: number): number[] {
	if (version === 1) return []
	const count = Math.floor(version / 7) + 2
	const interval = size === 145 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2
	const coordinates = [size - 7]
	for (let i = 1; i < count - 1; i++) coordinates[i] = coordinates[i - 1] - interval
	coordinates.push(6)
	return coordinates.reverse()
}

export function alignmentCenters(
	version: number,
	size: number,
): { row: number; column: number }[] {
	const coordinates = alignmentCoordinates(version, size)
	const last = coordinates.length - 1
	const centers = []
	for (const [rowIndex, row] of coordinates.entries()) {
		for (const [columnIndex, column] of coordinates.entries()) {
			// Only the three corners overlap finder patterns. Other targets may cross timing lines.
			if (
				(rowIndex === 0 && columnIndex === 0) ||
				(rowIndex === 0 && columnIndex === last) ||
				(rowIndex === last && columnIndex === 0)
			)
				continue
			centers.push({ row, column })
		}
	}
	return centers
}
