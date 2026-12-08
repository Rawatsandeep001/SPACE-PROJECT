
pipeline {
    agent any

    environment {
        DOCKER_REGISTRY = '192.168.73.203:8082'
        IMAGE_NAME = 'space-science'
    }

    stages {

        stage('Git Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Rawatsandeep001/SPACE-PROJECT.git'
            }
        }

        stage('SonarQube Analysis') {
            steps {
                script {
                    def scannerHome = tool 'sonar-scanner'

                    withSonarQubeEnv('SonarQube') {
                        sh """
                            "${scannerHome}/bin/sonar-scanner" \
                            -Dsonar.projectKey=sonar-project \
                            -Dsonar.projectName=sonar-project \
                            -Dsonar.sources=space-science/upload
                        """
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build \
                    -t ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER} .
                '''
            }
        }

        stage('Docker Push') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'nexus-credential',
                    usernameVariable: 'NEXUS_USER',
                    passwordVariable: 'NEXUS_PASS'
                )]) {
                    sh '''
                        echo "$NEXUS_PASS" | docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USER" --password-stdin

                        docker push ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}

                        docker logout "$DOCKER_REGISTRY"
                    '''
                }
            }
        }

        stage('Deploy Application') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'nexus-credential',
                    usernameVariable: 'NEXUS_USER',
                    passwordVariable: 'NEXUS_PASS'
                )]) {
                    sh '''
                        echo "$NEXUS_PASS" | docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USER" --password-stdin

                        docker pull ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}

                        docker logout "$DOCKER_REGISTRY"

                        docker rm -f space-science || true

                        docker run -d \
                            --name space-science \
                            -p 8090:80 \
                            --restart unless-stopped \
                            ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}
                    '''
                }
            }
        }
    }
}
