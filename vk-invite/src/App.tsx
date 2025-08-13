import { useCallback, useMemo, useRef, useState } from 'react'
import {
  Button,
  FormItem,
  FormLayoutGroup,
  Group,
  Header,
  Input,
  Panel,
  PanelHeader,
  ScreenSpinner,
  Spacing,
  Textarea,
  View,
} from '@vkontakte/vkui'
import bridge from '@vkontakte/vk-bridge'
import html2canvas from 'html2canvas'
import confetti from 'canvas-confetti'
import './App.css'

const PANEL_ID = 'main'

function App() {
  const [activePanel] = useState(PANEL_ID)
  const [isGenerating, setIsGenerating] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [message, setMessage] = useState('')
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)

  const isFormValid = useMemo(() => {
    return name.trim().length > 0 && date.trim().length > 0 && message.trim().length > 0
  }, [name, date, message])

  const handleGenerate = useCallback(async () => {
    if (!cardRef.current) return
    setIsGenerating(true)
    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
      })
      const dataUrl = canvas.toDataURL('image/png')
      setImageDataUrl(dataUrl)
      confetti({ particleCount: 80, spread: 65, origin: { y: 0.6 } })
    } catch (e) {
      console.error(e)
    } finally {
      setIsGenerating(false)
    }
  }, [])

  const handleDownload = useCallback(() => {
    if (!imageDataUrl) return
    const link = document.createElement('a')
    link.href = imageDataUrl
    link.download = 'invite.png'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [imageDataUrl])

  const dataUrlToBlob = (dataUrl: string): Blob => {
    const arr = dataUrl.split(',')
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png'
    const bstr = atob(arr[1])
    let n = bstr.length
    const u8arr = new Uint8Array(n)
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n)
    }
    return new Blob([u8arr], { type: mime })
  }

  const shareToStories = useCallback(async () => {
    if (!imageDataUrl) return
    try {
      const blob = dataUrlToBlob(imageDataUrl)
      const file = new File([blob], 'invite.png', { type: 'image/png' })
      await bridge.send('VKWebAppShowStoryBox', {
        background_type: 'image',
        file,
        attachment: {
          text: 'open',
        },
      } as any)
    } catch (e) {
      console.error('Share to stories error', e)
    }
  }, [imageDataUrl])

  const shareToWall = useCallback(async () => {
    if (!imageDataUrl) return
    try {
      // 1) Get token with photos, wall
      const appIdRaw = import.meta.env.VITE_VK_APP_ID
      const appId = appIdRaw ? Number(appIdRaw) : undefined
      const { access_token } = await bridge.send('VKWebAppGetAuthToken', {
        app_id: appId as number, // VK Bridge expects number; in test we may omit
        scope: 'photos,wall',
      } as any)

      // 2) Get upload server for wall photo
      const { response: uploadServer } = await bridge.send('VKWebAppCallAPIMethod', {
        method: 'photos.getWallUploadServer',
        params: {
          v: '5.199',
          access_token,
        },
      })

      // 3) Upload image to server
      const formData = new FormData()
      formData.append('photo', dataUrlToBlob(imageDataUrl), 'invite.png')
      const uploadUrl = uploadServer.upload_url as string
      const uploadRes = await fetch(uploadUrl, { method: 'POST', body: formData }).then((r) => r.json())

      // 4) Save wall photo
      const { response: saved } = await bridge.send('VKWebAppCallAPIMethod', {
        method: 'photos.saveWallPhoto',
        params: {
          v: '5.199',
          access_token,
          photo: uploadRes.photo,
          server: uploadRes.server,
          hash: uploadRes.hash,
        },
      })

      const ownerId = saved[0].owner_id
      const mediaId = saved[0].id
      const attachment = `photo${ownerId}_${mediaId}`

      // 5) Open wall post box
      await bridge.send('VKWebAppShowWallPostBox', {
        message: 'Приглашение',
        attachments: attachment,
      })
    } catch (e) {
      console.error('Share to wall error', e)
    }
  }, [imageDataUrl])

  return (
    <View activePanel={activePanel}>
      <Panel id={PANEL_ID}>
        <PanelHeader>Приглашение</PanelHeader>
        <Group header={<Header>Данные</Header>}>
          <FormLayoutGroup mode="vertical">
            <FormItem top="Имя">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Иван Иванов" />
            </FormItem>
            <FormItem top="Дата">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </FormItem>
            <FormItem top="Текст приглашения">
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ждём вас на празднике!" />
            </FormItem>
            <FormItem>
              <Button size="l" stretched disabled={!isFormValid} onClick={handleGenerate}>
                Сгенерировать изображение
              </Button>
            </FormItem>
          </FormLayoutGroup>
        </Group>

        <Group header={<Header>Превью</Header>}>
          <div
            ref={cardRef}
            style={{
              width: '100%',
              maxWidth: 512,
              margin: '0 auto',
              padding: 24,
              boxSizing: 'border-box',
              background: '#fff',
              borderRadius: 12,
              boxShadow: '0 2px 18px rgba(0,0,0,0.08)',
              textAlign: 'center',
            }}
          >
            <h2 style={{ margin: 0, marginBottom: 8 }}>{name || 'Имя'}</h2>
            <div style={{ opacity: 0.7, marginBottom: 12 }}>{date || 'Дата'}</div>
            <div style={{ whiteSpace: 'pre-wrap' }}>{message || 'Текст приглашения'}</div>
          </div>

          <Spacing size={16} />

          {imageDataUrl && (
            <div style={{ textAlign: 'center' }}>
              <img
                src={imageDataUrl}
                alt="invite"
                style={{ maxWidth: '100%', width: 320, borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}
              />
              <Spacing size={12} />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Button mode="primary" onClick={handleDownload}>
                  Скачать
                </Button>
                <Button mode="secondary" onClick={shareToStories}>
                  Поделиться в Истории
                </Button>
                <Button mode="secondary" onClick={shareToWall}>
                  Опубликовать на стене
                </Button>
              </div>
            </div>
          )}
        </Group>

        {isGenerating && <ScreenSpinner state="loading" />} 
      </Panel>
    </View>
  )
}

export default App
