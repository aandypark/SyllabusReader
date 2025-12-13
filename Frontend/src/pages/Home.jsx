import React from 'react'
import { useState, useEffect } from 'react'
import InputField from '../components/InputField'
import Events from '../components/Events'

const home = () => {
  const [isUploaded, setIsUploaded] = useState(false); 

  return (
    <div>
      {!isUploaded ? (
        <InputField onUpload={() => setIsUploaded(true)}/>
      ) : (
        <Events />
      )}

    </div>
  )
}

export default home;