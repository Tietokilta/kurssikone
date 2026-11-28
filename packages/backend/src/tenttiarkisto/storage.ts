import { BlobServiceClient, ContainerClient } from '@azure/storage-blob'
import { EXAM_CONTAINER, EXAM_STORAGE_CONNECTION_STRING } from '../utils/config'

let container: ContainerClient | null = null

const getContainer = () =>
  (container ??= BlobServiceClient.fromConnectionString(
    EXAM_STORAGE_CONNECTION_STRING
  ).getContainerClient(EXAM_CONTAINER))

/** The container is publicly readable, like tenttiarkisto's, so plain blob URLs work as links. */
export const blobUrl = (name: string) => getContainer().getBlobClient(name).url

export const uploadBlob = (name: string, data: Buffer, contentType: string) =>
  getContainer()
    .getBlockBlobClient(name)
    .uploadData(data, { blobHTTPHeaders: { blobContentType: contentType } })

export const deleteBlob = (name: string) =>
  getContainer()
    .deleteBlob(name, { deleteSnapshots: 'include' })
    .catch((error: { statusCode?: number }) => {
      if (error.statusCode !== 404) throw error
    })

/** Local dev only: Azurite starts empty. */
export const ensureContainer = () => getContainer().createIfNotExists({ access: 'blob' })
