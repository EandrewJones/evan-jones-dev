export type Dimensions = { width: number; height: number }

/**
 * Reads intrinsic dimensions from PNG, JPEG, or GIF headers. Content images
 * are checked into the repo, so this only ever sees files we control.
 */
export function imageSize(buffer: Buffer): Dimensions {
    if (isPng(buffer)) {
        return {
            width: buffer.readUInt32BE(16),
            height: buffer.readUInt32BE(20),
        }
    }
    if (isGif(buffer)) {
        return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) }
    }
    if (isJpeg(buffer)) {
        return jpegSize(buffer)
    }
    throw new Error('Unsupported image format (expected PNG, JPEG, or GIF)')
}

function isPng(buffer: Buffer) {
    return buffer.length >= 24 && buffer.toString('ascii', 1, 4) === 'PNG'
}

function isGif(buffer: Buffer) {
    return buffer.length >= 10 && buffer.toString('ascii', 0, 3) === 'GIF'
}

function isJpeg(buffer: Buffer) {
    return buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8
}

// Walk the JPEG segment list until a Start Of Frame marker, which carries the
// image dimensions.
function jpegSize(buffer: Buffer): Dimensions {
    let offset = 2
    while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
            throw new Error('Malformed JPEG: expected marker')
        }
        const marker = buffer[offset + 1]
        const isStartOfFrame =
            marker >= 0xc0 &&
            marker <= 0xcf &&
            marker !== 0xc4 &&
            marker !== 0xc8 &&
            marker !== 0xcc
        if (isStartOfFrame) {
            return {
                height: buffer.readUInt16BE(offset + 5),
                width: buffer.readUInt16BE(offset + 7),
            }
        }
        offset += 2 + buffer.readUInt16BE(offset + 2)
    }
    throw new Error('Malformed JPEG: no Start Of Frame segment found')
}
